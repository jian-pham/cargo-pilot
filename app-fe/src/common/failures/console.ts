import { errorFields, log } from './log';

/** Next writes errors as text over many lines, with whatever their message quotes. Here they become lines like the others. */
export function logConsole() {
  const writer = (level: 'WARN' | 'ERROR') => (...said: unknown[]) => {
    const error = said.find((one) => one instanceof Error);
    // Has a line of its own already (`onRequestError`).
    if (error && 'digest' in error) return;
    const fields = error ? errorFields(error) : undefined;
    log(level, 'next', fields ? `${fields.error.type}: ${fields.error.message}` : said.filter((one) => typeof one === 'string').join(' ').slice(0, 500), fields);
  };
  console.warn = writer('WARN');
  console.error = writer('ERROR');
}
