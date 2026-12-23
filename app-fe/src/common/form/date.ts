/** A date without a time, as the backend writes it: `2026-12-23`. Shown and typed as 23/12/2026 in both languages. */
const ISO = /^(\d{4})-(\d\d)-(\d\d)$/;

export function toDay(value: string): Date | undefined {
  const [, year, month, day] = (ISO.exec(value) ?? []).map(Number);
  if (!year || !month || !day) return undefined;
  const date = new Date(year, month - 1, day);
  // 31/02 would become 3 March.
  return date.getFullYear() === year && date.getMonth() === month - 1 ? date : undefined;
}

export const fromDay = (date: Date) =>
  [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

/** Text that is no date is returned as it is, so the user sees and corrects it. */
export const showDate = (value: string) => (toDay(value) ? value.replace(ISO, '$3/$2/$1') : value);

/** Reads 23/12/2026, 23-12-26, 23.12, 23122026 and 2026-12-23. Without a year it is this year. Returns null when it is no date. */
export function readDate(text: string, today = new Date()): string | null {
  const typed = text.trim();
  if (toDay(typed)) return typed;
  const match = /^(\d{1,2})[/.\- ](\d{1,2})(?:[/.\- ](\d{4}|\d\d))?$/.exec(typed) ?? /^(\d\d)(\d\d)(\d{4}|\d\d)$/.exec(typed);
  if (!match) return null;
  const [, day = '', month = '', year = String(today.getFullYear())] = match;
  const value = `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return toDay(value) ? value : null;
}
