// ADR 0005: common imports no module and no shell; a module imports another only through its `api`, and never the shell.
// ADR 0024: the application of system administrators (src/system) imports only common, and nothing of the customers' side imports it.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src', import.meta.url));
const owner = (path) => (path.startsWith('modules/') ? path.split('/').slice(0, 2).join('/') : path.split('/')[0]);

const errors = [];
let count = 0;
for (const entry of readdirSync(src, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.tsx?$/.test(entry.name)) continue;
  count++;
  const full = join(entry.parentPath, entry.name);
  const file = relative(src, full).replaceAll('\\', '/');
  const from = owner(file);
  if (from !== 'common' && from !== 'system' && from !== 'shell' && !from.startsWith('modules/')) continue;
  for (const [, target] of readFileSync(full, 'utf8').matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    const path = target.startsWith('@/') ? target.slice(2) : target.startsWith('.') ? posix.join(dirname(file), target) : null;
    if (path === null) continue;
    const to = owner(path);
    const allowed = to === from || to === 'common' || (from === 'shell' && to !== 'system') || (from.startsWith('modules/') && to.startsWith('modules/') && path.split('/')[2] === 'api');
    if (!allowed) errors.push(`${file} must not import ${target}`);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`boundaries: ${count} files checked`);
