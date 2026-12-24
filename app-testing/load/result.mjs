// From what k6 and the browser counted to lines of the history. No side effects, so result.test.mjs can prove it.
import { BROWSER, CHECKS_PASS, FLOWS, MAX_DROPPED, rateOf, RUNS, scenarioOf } from './plan.mjs';

export const COLUMNS = ['date', 'commit', 'run', 'flow', 'rate', 'p50', 'p95', 'p99', 'failed %', 'dropped', 'result', 'machine', 'note'];

export const median = (values) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)];
export const percentile = (values, share) => [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(values.length * share) - 1)];

const round = (value) => Math.round(value * 10) / 10;

/** One line for each flow of each step. `metrics` is k6's own summary. */
export function flowsOf(run, metrics) {
  return RUNS[run].flatMap((step) => Object.keys(FLOWS).map((flow) => {
    const name = scenarioOf(step, flow);
    const of = (metric) => metrics[metric]?.values ?? {};
    const times = of(`http_req_duration{scenario:${name},measured:yes}`);
    return {
      step: step.name, flow, rate: rateOf(step, flow),
      p50: round(times.med ?? 0), p95: round(times['p(95)'] ?? 0), p99: round(times['p(99)'] ?? 0),
      failed: round((of(`http_req_failed{scenario:${name}}`).rate ?? 1) * 100),
      dropped: of(`dropped_iterations{scenario:${name}}`).count ?? 0,
      checks: of(`checks{scenario:${name}}`).rate ?? 0,
    };
  }));
}

/** Several runs of one kind become one: the median of each number, but the worst of what must never happen. */
export function middle(runs) {
  return runs[0].map((line, i) => {
    const same = runs.map((lines) => lines[i]);
    const mid = Object.fromEntries(['p50', 'p95', 'p99', 'dropped'].map((key) => [key, median(same.map((one) => one[key]))]));
    return { ...line, ...mid, failed: Math.max(...same.map((one) => one.failed)), checks: Math.min(...same.map((one) => one.checks)) };
  });
}

/** The lines of the browser, each made of the milliseconds it measured. */
export const browserLines = (samples) => Object.keys(BROWSER).filter((flow) => samples[flow]?.length).map((flow) => ({
  step: '1x', flow, rate: '', p50: round(percentile(samples[flow], 0.5)), p95: round(percentile(samples[flow], 0.95)), p99: round(percentile(samples[flow], 0.99)),
  failed: 0, dropped: 0, checks: 1,
}));

/** Why a line is not good, or an empty list. `times` is off where they mean nothing, as on a shared runner. */
export function faults(line, { times = true } = {}) {
  const limit = FLOWS[line.flow]?.p95 ?? BROWSER[line.flow];
  const found = [];
  if (line.checks <= CHECKS_PASS) found.push(`${round(line.checks * 100)}% of the checks passed`);
  if (line.dropped >= MAX_DROPPED) found.push(`${line.dropped} calls could not be started, so the times do not count`);
  if (times && line.p95 >= limit) found.push(`p95 ${line.p95} ms, target ${limit} ms`);
  return found;
}

/** What must not happen once in a whole run. */
export function totals(metrics) {
  const count = (name) => metrics[name]?.values.count ?? 0;
  return [
    count('server_errors') && `${count('server_errors')} answers were a 5xx`,
    count('mixed_up') && `${count('mixed_up')} answers held data of another company`,
    count('lost_changes') && `${count('lost_changes')} times two people saved one record and it went wrong`,
    !metrics.iterations?.values.count && 'nothing ran',
  ].filter(Boolean);
}

const cell = (value) => (/[",\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value));
export const toCsv = (row) => COLUMNS.map((column) => cell(row[column] ?? '')).join(',');

export function parseCsv(text) {
  const [, ...lines] = text.trim().split('\n');
  return lines.filter(Boolean).map((line) => {
    const cells = [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain);
    return Object.fromEntries(COLUMNS.map((column, i) => [column, cells[i]]));
  });
}

/** How much slower p95 is than the last good measurement of the same flow, run and machine. null when there is none. */
export function slower(row, history) {
  const last = history.filter((old) => old.run === row.run && old.flow === row.flow && old.machine === row.machine && old.result === 'pass').at(-1);
  return last && Number(last.p95) > 0 ? round((row.p95 / Number(last.p95) - 1) * 100) : null;
}
