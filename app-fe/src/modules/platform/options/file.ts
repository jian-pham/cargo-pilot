import type { OptionFile } from './types';

/** Far above any real one, so that a film chosen by accident is not read. */
const LARGEST = 256 * 1024;

/** Hands the file to the browser as a download. */
export function save(file: OptionFile) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: `options-${file.tenant}-${file.version}.json` });
  link.click();
  URL.revokeObjectURL(url);
}

/** What stands in a chosen file, or null when it cannot be a configuration file. */
export async function read(file: File): Promise<object | null> {
  if (file.size > LARGEST) return null;
  try {
    const content: unknown = JSON.parse(await file.text());
    return typeof content === 'object' && content !== null && !Array.isArray(content) ? content : null;
  } catch {
    return null;
  }
}
