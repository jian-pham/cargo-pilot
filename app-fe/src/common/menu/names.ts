import type { ColumnEdit } from '@/common/grid/rowEditing';
import type { SupportedLanguage } from '@/common/languages/types';

/** One main name, and the names in other languages where somebody wrote them (ADR 0028). */
export type Named = { name: string; names: Record<string, string> };

/** The name for the reader. */
export const nameIn = ({ name, names }: Named, language: string) => names[language] ?? name;

export const NAME_LENGTH = 100;
/** The other names as one text, the way the backend keeps them. Empty without any. */
export const namesText = (names: Named['names']) => (Object.keys(names).length ? JSON.stringify(names) : '');
/** The same to read: `vi: Đối tác, ja: 取引先`. */
export const namesLine = (names: Named['names']) => Object.entries(names).map(([language, name]) => `${language}: ${name}`).join(', ');

/** Null when the text is not what the backend takes. An empty one means no other name. */
export function readNames(text: string): Named['names'] | null {
  if (!text.trim()) return {};
  try {
    const read: unknown = JSON.parse(text);
    if (typeof read !== 'object' || read === null || Array.isArray(read)) return null;
    const names = Object.entries(read).map(([language, name]): [string, unknown] => [language, typeof name === 'string' ? name.trim() : name]);
    return names.every(([language, name]) => /^[a-z]{2}$/.test(language) && typeof name === 'string' && name !== '' && name.length <= NAME_LENGTH)
      ? Object.fromEntries(names) as Named['names'] : null;
  } catch {
    return null;
  }
}
/** As they are sent: without spaces around them, and without the empty ones. */
export const tidyNames = (names: Named['names']): Named['names'] =>
  Object.fromEntries(Object.entries(names).map(([language, name]) => [language, name.trim()]).filter(([, name]) => name));
/** How a grid edits the column with the other names: a select of the `languages`, called `label`, and the name in the chosen one. */
export const namesEdit = <T,>(languages: SupportedLanguage[], label: string, of: (row: T) => Named['names'], put: (row: T, names: Named['names']) => T): ColumnEdit<T> => ({
  value: (row) => namesText(of(row)), names: label, options: () => languages.map(({ code, name }) => ({ value: code, label: name })), check: (text) => (readNames(text) ? undefined : 'names'), put: (row, text) => put(row, readNames(text) ?? {}),
});
