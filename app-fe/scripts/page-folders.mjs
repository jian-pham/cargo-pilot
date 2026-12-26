// Writes in which folder the page of each program is, for the screen Programs of /system, which may not import the pages themselves.
// src/shell/pages.ts stays the only index: this file is made from it. Usage: node scripts/page-folders.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const INDEX = 'src/shell/pages.ts';
const TARGET = 'src/common/navigation/page-folders.json';

const text = readFileSync(INDEX, 'utf8').replaceAll('\r\n', '\n');
const folders = new Map([...text.matchAll(/^import \{ (.+?) \} from '@\/(modules\/.+?)';$/gm)].flatMap(([, names, folder]) => names.split(', ').map((name) => [name, folder])));
const table = text.split('export const PAGES')[1]?.split('\n}')[0] ?? '';
// The pages of the trial are spread into the table, and no program of the product.
const pages = [...table.matchAll(/^ {2}(\w+): (\w+),$/gm)].map(([, code, name]) => [code, folders.get(name)]);
const lost = pages.filter(([, folder]) => !folder).map(([code]) => code);
if (!pages.length || lost.length) {
  console.error(`${INDEX}: ${lost.join(', ') || 'no page'} was not read. Does this script still read it the right way?`);
  process.exit(1);
}
const made = `${JSON.stringify(Object.fromEntries(pages), null, 2)}\n`;
if (!process.argv.includes('--check')) writeFileSync(TARGET, made);
else if (readFileSync(TARGET, 'utf8').replaceAll('\r\n', '\n') !== made) {
  console.error(`${TARGET} is out of date. Run: node scripts/page-folders.mjs`);
  process.exit(1);
}
console.log(`ok: ${pages.length} pages`);
