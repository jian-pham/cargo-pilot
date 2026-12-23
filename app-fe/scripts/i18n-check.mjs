// en.json is the source of truth: every other locale must hold exactly the same keys.
import { readFileSync } from 'node:fs';

const keys = (value, prefix = '') =>
  Object.entries(value).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [prefix + k]));
const load = (locale) => new Set(keys(JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), 'utf8'))));

const en = load('en');
const vi = load('vi');
const missing = [...en].filter((k) => !vi.has(k));
const extra = [...vi].filter((k) => !en.has(k));
if (missing.length || extra.length) {
  console.error('vi.json differs from en.json', { missing, extra });
  process.exit(1);
}
console.log(`i18n: ${en.size} keys match`);
