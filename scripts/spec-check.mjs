// Do the documents, the screens and the tests agree? Usage: node scripts/spec-check.mjs
// Fails when a built screen has no design or no story. Criteria without a test are only listed: a feature is built in steps.
// The calls are compared with api.md by ApiListTest in the backend, not here.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1e8 })
  .split('\n').filter((file) => file && existsSync(file));
const all = (pattern) => files.filter((file) => pattern.test(file)).map((file) => ({ file, text: readFileSync(file, 'utf8') }));
const problems = [];

const designs = all(/^app-document\/02-design\/.*\.md$/).map(({ text }) => text).join('\n');
const stories = all(/^app-fe\/stories\/screens\/.*\.stories\.tsx$/).map(({ text }) => text).join('\n');
/** The keys of the table `PAGES` in one of the two indexes. */
function pagesOf(file) {
  const table = readFileSync(file, 'utf8').split('export const PAGES')[1]?.split('\n}')[0] ?? '';
  const names = [...table.matchAll(/^ {2}'?([\w/-]+)'?: /gm)].map((found) => found[1]);
  if (!names.length) problems.push(`no page was found in ${file}: does this check still read it the right way?`);
  return names;
}
/** By the code of the program (ADR 0033). */
const screens = [...pagesOf('app-fe/src/shell/pages.ts'), 'PROFILE'];
for (const code of screens) {
  if (!new RegExp(`\\b${code}\\b`).test(designs)) problems.push(`${code}: no document in app-document/02-design names this screen`);
  // A record has its number behind the code: at('ADM_ORG_ROL_3').
  if (!new RegExp(`\\bat\\('${code}(_[a-z0-9]+)?'`).test(stories)) problems.push(`${code}: no story in app-fe/stories/screens opens this screen (ADR 0027)`);
}

// The pages of system administrators. They have no Storybook yet, so only their design is asked for.
for (const page of pagesOf('app-fe/src/system/shell/pages.ts')) {
  if (!designs.includes(`\`/${page}\``) && !designs.includes(`\`/system/{lang}/${page}\``)) {
    problems.push(`/system/{lang}/${page}: no document in app-document/02-design names this page by its address`);
  }
}

// The languages (ADR 0029): the backend's configuration, the frontend's list and the message files of both.
{
  const configured = readFileSync('app-be/app/src/main/resources/application.yml', 'utf8').split(/^ {2}languages:\n/m)[1]?.split(/^ {2}\S/m)[0] ?? '';
  const backend = [...configured.matchAll(/\{ code: (\w+), name: (.+?) \}/g)].map(([, code, name]) => `${code} ${name}`);
  const fallback = /default-code: (\w+)/.exec(configured)?.[1];
  const address = readFileSync('app-fe/src/common/navigation/address.ts', 'utf8');
  const codes = [...(/LANGUAGES = \[(.*?)\]/.exec(address)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((found) => found[1]);
  const names = Object.fromEntries([...(/LANGUAGE_NAMES.*?= \{(.*?)\}/.exec(address)?.[1] ?? '').matchAll(/(\w+): '(.*?)'/g)].map(([, code, name]) => [code, name]));
  const frontend = codes.map((code) => `${code} ${names[code]}`);
  if (!backend.length || !codes.length) problems.push('no language was found in application.yml or address.ts: does this check still read them the right way?');
  if (backend.join() !== frontend.join()) problems.push(`languages differ: application.yml of the backend has ${backend.join(', ')}, and address.ts of the frontend ${frontend.join(', ')}`);
  if (fallback !== codes[0]) problems.push(`the default language of the backend is ${fallback}, and the first one of address.ts ${codes[0]}`);
  const folders = new Map();
  for (const file of files) {
    const [, folder, code] = /^(app-fe|app-be\/.*src\/main\/resources)\/messages\/(\w+)\//.exec(file) ?? [];
    if (folder) folders.set(folder, (folders.get(folder) ?? new Set()).add(code));
  }
  for (const [folder, found] of folders) {
    if ([...found].sort().join() !== [...codes].sort().join()) problems.push(`${folder}/messages has ${[...found].sort().join(', ')}, and the languages are ${[...codes].sort().join(', ')}`);
  }
}

// The functions of buttons (ADR 0034): the backend declares them, a page of the frontend has their code, and people read their text.
{
  const source = all(/^app-fe\/src\/modules\/.*\.tsx$/).map(({ text }) => text).join('\n');
  const texts = JSON.parse(readFileSync('app-fe/messages/en/system/programButtons.json', 'utf8'));
  const declared = all(/\/src\/main\/resources\/page-buttons\/.*\.yml$/);
  if (!declared.length) problems.push('no page-buttons/*.yml was found: does this check still look in the right place?');
  for (const { file, text } of declared) {
    for (const [, name] of text.matchAll(/^ {6}- \{ name: ([\w-]+), rights:/gm)) {
      if (!source.includes(`'${name}': {`)) problems.push(`${file}: no page in app-fe/src/modules has the function ${name}`);
      if (!texts.functions[name]) problems.push(`${file}: the function ${name} has no text in messages/en/system/programButtons.json`);
    }
    for (const [, name] of text.matchAll(/^ {6}- \{ name: (\w+)(?:, values: .*)? \}$/gm)) {
      if (!texts.fields[name]) problems.push(`${file}: the field ${name} has no text in messages/en/system/programButtons.json`);
    }
  }
  // The fields that a record offers to the rules of a program.
  for (const { file, text } of all(/\/src\/main\/java\/.*Save\.java$/)) {
    for (const [, name] of text.matchAll(/^\s+\.(?:text|yesNo)\("(\w+)"/gm)) {
      if (!texts.fields[name]) problems.push(`${file}: the field ${name} has no text in messages/en/system/programButtons.json`);
    }
  }
}

// What options change on the screens (ADR 0038): a sheet names only options and choices that the backend has, and an option that acts on
// screens alone is in a sheet.
{
  const java = all(/^app-be\/modules\/.*\/src\/main\/java\/.*\.java$/).map(({ text }) => text).join('\n');
  const enums = new Map([...java.matchAll(/^public enum (\w+) \{([^}(;]*)/gm)].map(([, name, body]) => [name, body.match(/\b[A-Z][A-Z_]*\b/g) ?? []]));
  const options = new Map([...java.matchAll(/LogicOption\.choice\("([\w.-]+)", (\w+)\.\w+[^;]*;/g)].map(([text, name, type]) => [name, { choices: enums.get(type) ?? [], onScreen: text.includes('.onScreen()') }]));
  // A number has no choices, and a sheet says what it limits at `*`.
  for (const [text, name] of java.matchAll(/LogicOption\.number\("([\w.-]+)"[^;]*;/g)) options.set(name, { choices: text.includes('.shown()') ? ['*'] : [], onScreen: false });
  const sheets = all(/^app-fe\/src\/modules\/.*\/opts\.ts$/);
  if (!options.size || !sheets.length) problems.push('no option or no opts.ts was found: does this check still look in the right place?');
  const used = new Set();
  for (const { file } of sheets) {
    for (const [option, choices] of Object.values(await import(new URL(`../${file}`, import.meta.url))).flatMap((sheet) => Object.entries(sheet))) {
      used.add(option);
      if (!options.has(option)) { problems.push(`${file}: no module of the backend has the option ${option}`); continue; }
      for (const choice of Object.keys(choices)) if (!options.get(option).choices.includes(choice)) problems.push(`${file}: the option ${option} has no choice ${choice}`);
    }
  }
  // What the options do to the values of a form (ADR 0040): one file for each, in `steps/`.
  for (const { file, text } of all(/^app-fe\/src\/modules\/.*\/steps\/.*\.ts$/)) {
    const [, option] = /screenStep<\w+>\('([\w.-]+)'/.exec(text) ?? [];
    if (!option || !options.has(option)) { problems.push(`${file}: no module of the backend has the option ${option}`); continue; }
    for (const [, choice] of text.matchAll(/^ {2}(\w+): \{/gm)) if (!options.get(option).choices.includes(choice)) problems.push(`${file}: the option ${option} has no choice ${choice}`);
  }
  for (const [option, { onScreen }] of options) if (onScreen && !used.has(option)) problems.push(`${option}: it acts on screens only, and no opts.ts has it`);
}

// The names of fields and columns that a company can change (02-design/screen-setup.md): the backend has ours for the options screen, and the
// messages of the page for everything else. A page takes its messages from the file that `names` in its index.ts says.
{
  const table = readFileSync('app-fe/src/shell/pages.ts', 'utf8');
  const texts = all(/\/src\/main\/resources\/messages\/\w+\/\w+\.properties$/)
    .flatMap(({ file, text }) => [...text.matchAll(/^setting\.([A-Z]{3}_[A-Z]{3}_[A-Z]{3})\.(\w+)=(.*?)\r?$/gm)].map(([, place, field, name]) => ({ file, place, field, name })));
  if (!texts.length) problems.push('no name of a field was found in messages/*.properties: does this check still look in the right place?');
  const namesOf = (place) => {
    const page = new RegExp(`^ {2}${place}: (\\w+),`, 'm').exec(table)?.[1];
    const from = new RegExp(`import \\{[^}]*\\b${page}\\b[^}]*\\} from '@/(.+?)'`).exec(table)?.[1];
    const index = from && `app-fe/src/${from}/index.ts`;
    return index && existsSync(index) ? new RegExp(`const ${page}: Page = \\{[^]*?^ {2}names: '(\\w+)'[^]*?^\\};`, 'm').exec(readFileSync(index, 'utf8'))?.[1] : undefined;
  };
  for (const place of new Set(texts.map((text) => text.place))) {
    const names = namesOf(place);
    if (!names) { problems.push(`${place}: its page has no \`names\` in index.ts, so a name that a company gives to a field would not be seen`); continue; }
    for (const { file, field, name } of texts.filter((text) => text.place === place)) {
      const ours = `app-fe/messages/${/\/messages\/(\w+)\//.exec(file)[1]}/${names}.json`;
      const shown = JSON.parse(readFileSync(ours, 'utf8'))[field];
      if (shown !== name) problems.push(`${place}: ${field} is called ${name} in ${file}, and ${shown} in ${ours}`);
    }
  }
}

/** The word before a number, as in "users AC-3" or `andTenantsAc9`, and the document it means. */
const FEATURES = {
  history: 'history', menu: 'menu-and-programs', roles: 'roles-and-permissions', settings: 'tenant-options', tenants: 'tenants-and-subscriptions',
  users: 'users-and-offices', errors: 'frontend-errors', shipment: 'shipment', locations: 'locations', buttons: 'buttons', logic: 'logic-without-release',
  choice: 'code-lists', options: 'logic-options', demo: 'option-effects',
};
/** What a number without a word means in these files. The first match counts. */
const DEFAULTS = [
  [/DemoOrders|option-demo/, 'demo'],
  [/LogicOption|logic-options|tenant-logic/, 'options'],
  [/Choice|choice/, 'choice'], [/Buttons|buttons/, 'buttons'], [/Rules|rules|warnings/, 'logic'],
  [/Location|location/, 'locations'],
  [/History|history|Gateway/, 'history'], [/Setting|Option|settings|options/, 'settings'], [/PackageOnEach|SystemCalls|Catalog|tenants/, 'tenants'],
  [/Roles|Rights|controls/, 'roles'], [/Users|Offices|administration/, 'users'], [/Menu|Program|menu|programs/, 'menu'],
];
const proven = new Map(Object.values(FEATURES).map((name) => [name, new Set()]));
const unclear = new Set();

for (const { file, text } of all(/Test\.java$|\.spec\.ts$|\.test\.mjs$/)) {
  const usual = DEFAULTS.find(([pattern]) => pattern.test(file.split('/').at(-1)))?.[1];
  const add = (word, number) => {
    const feature = FEATURES[word?.toLowerCase()] ?? FEATURES[usual];
    if (feature) proven.get(feature).add(Number(number)); else unclear.add(file);
  };
  // "users AC-1, AC-3 and AC-4", "Users AC-1 to 3"
  for (const [group, word] of text.matchAll(/(?:\b([A-Za-z]+),? )?\bAC-\d+(?:(?:, | and | to )(?:AC-)?\d+\b)*/g)) {
    const numbers = [...group.matchAll(/( to )?(?:AC-)?(\d+)/g)];
    numbers.forEach(([, range, number], index) => {
      for (let n = range ? Number(numbers[index - 1][2]) + 1 : Number(number); n <= Number(number); n++) add(word, n);
    });
  }
  // void ac3AndAc9..., void ac6AndTenantsAc9..., void ac1ToAc3And...
  for (const [, name] of text.matchAll(/void (ac\d\w*)/g)) {
    let last = 0;
    for (const [, range, word, number] of name.matchAll(/(?:(To)|And([A-Z][a-z]+)?)?[aA]c(\d+)/g)) {
      for (let n = range ? last + 1 : Number(number); n <= Number(number); n++) add(word, n);
      last = Number(number);
    }
  }
}

console.log('Criteria that no test names, in approved documents:');
let missing = 0;
for (const { file, text } of all(/^app-document\/0[12]-\w+\/[a-z][\w-]*\.md$/)) {
  const criteria = [...text.matchAll(/^- \*\*AC-(\d+)/gm)].map((found) => Number(found[1]));
  if (!criteria.length || !/^- \*\*Status:\*\* (Approved|Built|Accepted)/m.test(text)) continue;
  const name = file.split('/').at(-1).replace('.md', '');
  if (!proven.has(name)) { problems.push(`${file}: has criteria, but FEATURES in scripts/spec-check.mjs does not know it`); continue; }
  const open = criteria.filter((number) => !proven.get(name).has(number));
  missing += open.length;
  if (open.length) console.log(`  ${name}: ${open.map((number) => `AC-${number}`).join(', ')} (${criteria.length - open.length} of ${criteria.length} have one)`);
}
if (!missing) console.log('  none');
for (const file of unclear) console.log(`  ${file}: say which feature is meant, such as "users AC-3"`);

if (problems.length) {
  console.error(`\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(`ok: ${screens.length} screens have a design and a story`);
