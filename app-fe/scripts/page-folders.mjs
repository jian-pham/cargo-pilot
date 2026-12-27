// Writes the names of the pages that there are, for the screen Programs of /system, which may not import the pages themselves.
// src/shell/pages.ts declares them: this file is made from it. Usage: node scripts/page-folders.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const INDEX = 'src/shell/pages.ts';
const TARGET = 'src/common/navigation/page-folders.json';

const text = readFileSync(INDEX, 'utf8').replaceAll('\r\n', '\n');
const folders = new Map([...text.matchAll(/^import \{ (.+?) \} from '@\/(modules\/.+?)';$/gm)].flatMap(([, names, folder]) => names.split(', ').map((name) => [name, folder])));
const table = text.split('export const PAGES')[1]?.split('\n}')[0] ?? '';
const lines = table.split('\n').slice(1).filter((line) => line.trim());
const pages = lines.map((line) => /^ {2}'([\w/-]+)': (\w+),$/.exec(line)?.slice(1) ?? [line, '']);
// The name says where the page is: its folder, and one word more where a folder has several.
const lost = pages.filter(([name, page]) => { const folder = folders.get(page); return !folder || (name !== folder && !name.startsWith(`${folder}/`)); }).map(([name]) => name);
if (!pages.length || lost.length) {
  console.error(`${INDEX}: ${lost.join(', ') || 'no page'} is not named after its folder, or was not read. Does this script still read it the right way?`);
  process.exit(1);
}
const made = `${JSON.stringify(pages.map(([name]) => name), null, 2)}\n`;
if (!process.argv.includes('--check')) writeFileSync(TARGET, made);
else if (readFileSync(TARGET, 'utf8').replaceAll('\r\n', '\n') !== made) {
  console.error(`${TARGET} is out of date. Run: node scripts/page-folders.mjs`);
  process.exit(1);
}
console.log(`ok: ${pages.length} pages`);
