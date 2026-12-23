// Runs k6 from its Docker image, so nothing has to be installed. Usage: node load/run.mjs smoke|load
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const profile = process.argv[2] ?? 'smoke';
const env = ['API_URL', 'WEB_URL'].flatMap((name) => (process.env[name] ? ['-e', `${name}=${process.env[name]}`] : []));
const { status } = spawnSync(
  'docker',
  ['run', '--rm', '--add-host=host.docker.internal:host-gateway', '-v', `${fileURLToPath(new URL('.', import.meta.url))}:/load:ro`,
    '-e', `PROFILE=${profile}`, ...env, 'grafana/k6:latest', 'run', '--quiet', '/load/partners.js'],
  { stdio: 'inherit' },
);
process.exit(status ?? 1);
