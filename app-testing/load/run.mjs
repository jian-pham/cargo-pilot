// Load tests with k6 from its Docker image, so nothing but Docker and Node has to be installed.
// Usage: node load/run.mjs up | smoke | load | stress | soak | round | down   [--no-history] [--quick]
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RUNS } from './plan.mjs';
import { browserLines, COLUMNS, faults, flowsOf, middle, parseCsv, slower, toCsv, totals } from './result.mjs';

const K6 = 'grafana/k6:2.4.0';
const here = fileURLToPath(new URL('.', import.meta.url));
const root = fileURLToPath(new URL('../../', import.meta.url));
const HISTORY = `${here}history.csv`;
/** The project of Compose to test. CI names the stack it has started already and throws away anyway. */
const stack = process.env.LOAD_STACK ?? 'cargo-pilot-load';
const ours = stack === 'cargo-pilot-load';
const WEB = 'http://localhost:3090';

const out = (command, args, options = {}) => execFileSync(command, args, { encoding: 'utf8', cwd: root, maxBuffer: 1 << 28, ...options }).trim();
const git = (...args) => out('git', args);
const say = (text) => console.error(text);
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

const compose = (args, commit) => execFileSync('docker', ['compose', '-f', 'deploy/docker-compose.yml', '-f', 'app-testing/load/stack.yml', ...args],
  { cwd: root, stdio: 'inherit', env: { ...process.env, LOAD_COMMIT: commit } });

function seed() {
  const sql = readFileSync(`${here}seed.sql`);
  for (const tenant of ['acme', 'globex']) {
    execFileSync('docker', ['exec', '-i', `${stack}-db-1`, 'psql', '-q', '-v', 'ON_ERROR_STOP=1', '-U', 'cargopilot', '-d', `cargopilot_${tenant}`], { input: sql, stdio: ['pipe', 'ignore', 'inherit'] });
  }
}

/** Ends with some calls that nobody judges, because the Java programs are slow until they are warm. */
async function up() {
  if (!ours) throw new Error('LOAD_STACK names a stack that is started elsewhere');
  const changed = git('status', '--porcelain', '--', 'app-be', 'app-fe', 'deploy');
  compose(['up', '-d', '--build', '--wait', 'web', 'broker'], changed ? 'uncommitted' : git('rev-parse', 'HEAD'));
  seed();
  await k6('smoke');
}

const down = () => compose(['down', '-v', '--rmi', 'local', '--remove-orphans'], 'none');

/** The commit whose application runs, or why no line may be written: a line must point to code that exists. */
function commitToRecord() {
  const dirty = git('status', '--porcelain').split('\n').filter((line) => line && !line.endsWith('load/history.csv'));
  if (dirty.length) return { reason: 'there are changes that are not committed' };
  const built = out('docker', ['inspect', '-f', '{{index .Config.Labels "cargo-pilot.commit"}}', `${stack}-app-1`]);
  try {
    execFileSync('git', ['diff', '--quiet', built, 'HEAD', '--', 'app-be', 'app-fe', 'deploy'], { cwd: root, stdio: 'ignore' });
  } catch {
    return { reason: 'the stack was built from other code; run "up" again' };
  }
  return { commit: git('rev-parse', '--short', 'HEAD') };
}

const start = (command, args) => {
  const child = spawn(command, args, { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
  let text = '';
  child.stdout.on('data', (part) => { text += part; });
  return new Promise((done, fail) => {
    child.on('error', fail);
    child.on('close', (code) => done({ code, text }));
  });
};

/** CPU and memory of each container and the connections of PostgreSQL, until it is stopped. */
function watch() {
  const peak = {};
  let running = true;
  const keep = (name, value) => { peak[name] = Math.max(peak[name] ?? 0, value); };
  const loop = (async () => {
    const ids = out('docker', ['ps', '-q', '--filter', `label=com.docker.compose.project=${stack}`]).split('\n');
    while (running) {
      const { text } = await start('docker', ['stats', '--no-stream', '--format', '{{.Name}} {{.CPUPerc}} {{.MemUsage}}', ...ids]);
      for (const line of text.trim().split('\n')) {
        const [, name, cpu, amount, unit] = /^(\S+) ([\d.]+)% ([\d.]+)([KMG])iB/.exec(line) ?? [];
        if (!name) continue;
        const short = name.replace(`${stack}-`, '').replace(/-1$/, '');
        keep(`${short} CPU %`, Math.round(Number(cpu)));
        keep(`${short} MB`, Math.round(Number(amount) * { K: 1 / 1024, M: 1, G: 1024 }[unit]));
      }
      const { text: used } = await start('docker', ['exec', `${stack}-db-1`, 'psql', '-U', 'cargopilot', '-Atc', "select count(*) from pg_stat_activity where datname like 'cargopilot_%' and state is not null"]);
      keep('db connections', Number(used));
      await wait(3000);
    }
  })();
  return async () => { running = false; await loop; return peak; };
}

async function k6(run, quick = false) {
  const args = ['run', '--rm', '--network', `${stack}_default`, '-v', `${here}:/load:ro`, '-e', `RUN=${run}`, '-e', `QUICK=${quick ? 'yes' : 'no'}`, '-e', 'API_URL=http://gateway:8080', '-e', 'WEB_URL=http://web:3000',
    K6, 'run', '--quiet', '/load/flows.js'];
  const { code, text } = await start('docker', args);
  if (code !== 0) throw new Error(`k6 stopped with ${code}`);
  return JSON.parse(text);
}

/** Runs one kind, prints each flow, writes the history, and says whether all is well. */
async function measure(run, { times = true, history = true, quick = false } = {}) {
  const record = history ? commitToRecord() : null;
  if (record?.reason) throw new Error(`No line can be written to the history: ${record.reason}. Or add --no-history.`);
  const repeat = run === 'load' ? 3 : 1;
  const seconds = RUNS[run].reduce((sum, step) => sum + (quick ? 15 : step.seconds) + 5, 0);
  say(`\n${run}: ${repeat} x ${seconds} s on ${stack}`);
  const stop = watch();
  const rounds = [];
  const never = [];
  const samples = {};
  let peak;
  try {
    for (let i = 0; i < repeat; i++) {
      const browser = run === 'load' ? start(process.execPath, [`${here}browser.mjs`, WEB, String(seconds - 10)]) : null;
      const metrics = await k6(run, quick);
      never.push(...totals(metrics));
      rounds.push(flowsOf(run, metrics));
      if (!browser) continue;
      const { code, text } = await browser;
      if (code !== 0) { never.push('the browser stopped with an error'); continue; }
      for (const [flow, values] of Object.entries(JSON.parse(text))) (samples[flow] ??= []).push(...values);
    }
  } finally {
    peak = await stop();
  }
  const lines = [...middle(rounds), ...browserLines(samples)];
  const docker = JSON.parse(out('docker', ['info', '--format', '{"cpu":{{.NCPU}},"memory":{{.MemTotal}}}']));
  const machine = `${docker.cpu} CPU ${Math.round(docker.memory / 2 ** 30)} GB`;
  const note = Object.entries(peak).map(([name, value]) => `${name} ${value}`).join('; ');
  const old = existsSync(HISTORY) ? parseCsv(readFileSync(HISTORY, 'utf8')) : [];
  const rows = lines.map((line) => {
    const wrong = faults(line, { times });
    const row = {
      date: new Date().toISOString().slice(0, 16), commit: record?.commit, run: `${run}-${line.step}`, flow: line.flow, rate: line.rate,
      p50: line.p50, p95: line.p95, p99: line.p99, 'failed %': line.failed, dropped: line.dropped,
      result: wrong.length || never.length ? 'FAIL' : 'pass', machine, note: [...wrong, note].join('; '),
    };
    const change = slower(row, old);
    say(`  ${wrong.length ? 'x' : 'ok'} ${`${line.step} ${line.flow}`.padEnd(20)} p50 ${line.p50}  p95 ${line.p95}  p99 ${line.p99} ms`
      + `${change === null ? '' : `  ${change > 0 ? '+' : ''}${change}%${change > 20 ? ' SLOWER' : ''}`}${wrong.length ? `  ${wrong.join('; ')}` : ''}`);
    return row;
  });
  for (const fault of never) say(`  x ${fault}`);
  say(`  highest: ${note}`);
  mkdirSync(`${here}results`, { recursive: true });
  writeFileSync(`${here}results/${run}.json`, JSON.stringify({ rows, peak, rounds, samples }, null, 1));
  if (record) appendFileSync(HISTORY, `${rows.map(toCsv).join('\n')}\n`);
  // Stress looks for the load at which it gives way, so missing a target there is an answer and no failure.
  const good = !never.length && (run === 'stress' || rows.every(({ result }) => result === 'pass'));
  say(good ? `${run}: pass` : `${run}: FAIL`);
  return good;
}

/** The stack must be itself again within a minute after the stress. */
async function recovers() {
  const since = Date.now();
  while (Date.now() - since < 60_000) if (await measure('smoke', { history: false })) return true;
  say('recovery: FAIL, smoke did not pass within a minute');
  return false;
}

async function round(history) {
  await up();
  // Warm under the normal load too: what a user meets all day is measured, not the first minute.
  await k6('load');
  const good = [await measure('load', { history }), await measure('stress', { history }), await recovers(), await measure('soak', { history })];
  down();
  return good.every(Boolean);
}

const [what = 'smoke', ...flags] = process.argv.slice(2);
const quick = flags.includes('--quick');
const history = !quick && !flags.includes('--no-history');
if (!existsSync(HISTORY)) writeFileSync(HISTORY, `${COLUMNS.join(',')}\n`);
try {
  if (what === 'up') await up();
  else if (what === 'down') down();
  else if (what === 'round') process.exitCode = (await round(history)) ? 0 : 1;
  else if (what === 'smoke') {
    seed();
    process.exitCode = (await measure('smoke', { history: false, times: !process.env.CI })) ? 0 : 1;
  } else if (RUNS[what]) process.exitCode = (await measure(what, { history, quick })) ? 0 : 1;
  else throw new Error(`unknown: ${what}`);
} catch (error) {
  say(error.message);
  process.exitCode = 1;
}
