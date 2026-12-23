// Runs a next command for the application of system administrators: node scripts/system.mjs dev -p 3001
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
spawn(process.execPath, [next, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, SITE: 'system' } }).on('exit', (code) => process.exit(code ?? 1));
