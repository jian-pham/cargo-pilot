// Writes the codes that there is a page for, for the screen Programs of /system, which may not import the pages themselves.
// src/shell/pages.ts declares them: this file is made from it. Usage: node scripts/page-ids.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const INDEX = 'src/shell/pages.ts';
const TARGET = 'src/common/navigation/page-ids.json';

const text = readFileSync(INDEX, 'utf8').replaceAll('\r\n', '\n');
const table = text.split('export const PAGES')[1]?.split('\n}')[0] ?? '';
const lines = table.split('\n').slice(1).filter((line) => line.trim());
const ids = lines.map((line) => /^ {2}([A-Z]{3}_[A-Z]{3}_[A-Z]{3}(?:_0\d\d)?): \w+,$/.exec(line)?.[1]);
if (!ids.length || ids.includes(undefined)) {
  console.error(`${INDEX}: ${lines[ids.indexOf(undefined)]?.trim() ?? 'no page'}: a line must be a code and its page, such as MDM_CMP_PTN: partners,`);
  process.exit(1);
}
const made = `${JSON.stringify(ids, null, 2)}\n`;
if (!process.argv.includes('--check')) writeFileSync(TARGET, made);
else if (readFileSync(TARGET, 'utf8').replaceAll('\r\n', '\n') !== made) {
  console.error(`${TARGET} is out of date. Run: node scripts/page-ids.mjs`);
  process.exit(1);
}
console.log(`ok: ${ids.length} pages`);
