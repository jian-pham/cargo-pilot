import type { ColumnEdit } from '@/common/grid/rowEditing';

/** One main name, and the names in other languages where somebody wrote them (ADR 0028). */
export type Named = { name: string; names: Record<string, string> };

/** The name for the reader. */
export const nameIn = ({ name, names }: Named, language: string) => names[language] ?? name;

/** The other names as they are typed: JSON, in one line. */
export const namesText = (names: Named['names']) => (Object.keys(names).length ? JSON.stringify(names) : '');
/** The same to read: `vi: Đối tác, ja: 取引先`. */
export const namesLine = (names: Named['names']) => Object.entries(names).map(([language, name]) => `${language}: ${name}`).join(', ');

/** Null when the text is not what the backend takes. Nothing typed means no other name. */
export function readNames(text: string): Named['names'] | null {
  if (!text.trim()) return {};
  try {
    const read: unknown = JSON.parse(text);
    if (typeof read !== 'object' || read === null || Array.isArray(read)) return null;
    const names = Object.entries(read).map(([language, name]): [string, unknown] => [language, typeof name === 'string' ? name.trim() : name]);
    return names.every(([language, name]) => /^[a-z]{2}$/.test(language) && typeof name === 'string' && name !== '' && name.length <= 100)
      ? Object.fromEntries(names) as Named['names'] : null;
  } catch {
    return null;
  }
}
/** How a grid edits the column with the other names. `check` gives a key of `fieldErrors`. */
export const namesEdit = <T,>(of: (row: T) => Named['names'], put: (row: T, names: Named['names']) => T): ColumnEdit<T> => ({
  value: (row) => namesText(of(row)), check: (text) => (readNames(text) ? undefined : 'names'), put: (row, text) => put(row, readNames(text) ?? {}),
});
