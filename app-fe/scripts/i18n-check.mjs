// messages/{locale}/{namespace}.json: English is the source of truth, every other locale holds the same files and keys.
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../messages/', import.meta.url);
const locales = ['en', 'vi'];
const problems = [];

/** The full keys below one value. Anything that next-intl could not show as text is a problem. */
function keysOf(value, path, key) {
  if (typeof value === 'string' && value.trim()) return [key];
  if (value === null || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value).length) {
    problems.push(`${path}: "${key}" must be a text or a group of texts, and not empty`);
    return [key];
  }
  return Object.entries(value).flatMap(([name, child]) => {
    if (name.includes('.')) problems.push(`${path}: "${name}" must not contain a dot`);
    return keysOf(child, path, `${key}.${name}`);
  });
}

/**
 * File name to keys, or to null when it cannot be read. src/i18n.ts loads messages/{locale}/*.json; the application of system
 * administrators also loads messages/{locale}/system/*.json (src/system/i18n.ts). Nothing else is loaded.
 */
function load(locale, folder = '', files = new Map()) {
  for (const entry of readdirSync(new URL(`${locale}/${folder}`, root), { withFileTypes: true })) {
    const name = folder + entry.name;
    const path = `messages/${locale}/${name}`;
    if (entry.isDirectory() && name === 'system') {
      load(locale, 'system/', files);
      continue;
    }
    if (!entry.isFile() || !/^[A-Za-z][\w-]*\.json$/.test(entry.name)) {
      problems.push(`${path}: not a {namespace}.json file`);
      continue;
    }
    files.set(name, null);
    try {
      const content = JSON.parse(readFileSync(new URL(`${locale}/${name}`, root), 'utf8'));
      if (typeof content === 'string') problems.push(`${path}: must hold an object`);
      else files.set(name, new Set(keysOf(content, path, entry.name.slice(0, -'.json'.length))));
    } catch (error) {
      problems.push(`${path}: not valid JSON (${error.message})`);
    }
  }
  return files;
}

for (const name of readdirSync(root)) if (!locales.includes(name)) problems.push(`messages/${name}: never loaded`);

const [en, ...others] = locales.map((locale) => load(locale));
others.forEach((other, i) => {
  for (const file of new Set([...en.keys(), ...other.keys()])) {
    const path = `messages/${locales[i + 1]}/${file}`;
    const expected = en.get(file);
    const actual = other.get(file);
    if (!other.has(file)) problems.push(`${path}: missing file, it exists in en`);
    else if (!en.has(file)) problems.push(`${path}: extra file, it does not exist in en`);
    else if (expected && actual) {
      for (const key of expected.difference(actual)) problems.push(`${path}: missing key "${key}"`);
      for (const key of actual.difference(expected)) problems.push(`${path}: extra key "${key}"`);
    }
  }
});

for (const file of en.keys()) if (file.startsWith('system/') && en.has(file.slice('system/'.length))) problems.push(`messages/en/${file}: the name is taken outside system/`);

if (problems.length) {
  console.error(`i18n: ${problems.length} problem(s)\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
  process.exit(1);
}
const total = [...en.values()].reduce((sum, keys) => sum + keys.size, 0);
console.log(`i18n: ${total} keys in ${en.size} files match`);
