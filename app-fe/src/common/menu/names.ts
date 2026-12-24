/** One main name, and the names in other languages where somebody wrote them (ADR 0028). */
export type Named = { name: string; names: Record<string, string> };

/** The name for the reader. */
export const nameIn = ({ name, names }: Named, language: string) => names[language] ?? name;

/** What the box for the other names shows as an example. */
export const NAMES_EXAMPLE = '{"vi": "…", "ja": "…"}';
export const namesText = (names: Named['names']) => (Object.keys(names).length ? JSON.stringify(names, null, 2) : '');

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
/** For the box with the other names. A key of `fieldErrors`. */
export const namesJson = ({ value }: { value: string }) => (readNames(value) ? undefined : 'names');
