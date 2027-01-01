import { ApiFailure } from '@/common/api/failure';
import { isAmount, readAmount } from '@/common/form/amount';

/** A row of a table in the form: its cells as they were typed. `id` is only for the table, which needs a key for each row. */
export type Line = { id: number; [field: string]: string | number };
/** A column, by a field of the line. Its heading is the text with that name in the file of the gate. */
export type LineColumn = { field: string; kind: 'text' | 'amount' | 'whole'; required?: boolean; /** Letters of a text. */ most?: number; /** The largest number. */ max?: number; width?: number };
/** `code` is a key of `fieldErrors`, for what we found ourselves. */
export type WrongCell = { line: number; field: string; code?: 'NotBlank' | 'invalid'; message?: string };

export const MOST_LINES = 50;

let last = 0;
export const textOf = (value: unknown) => String(value ?? '');
export const emptyLine = (columns: LineColumn[]): Line => ({ ...Object.fromEntries(columns.map(({ field }) => [field, ''])), id: ++last });
/** What the backend has, as it stands in the cells. */
export const linesOf = (columns: LineColumn[], rows: object[] = []): Line[] => rows.map((row) => (
  { ...Object.fromEntries(columns.map(({ field }) => [field, textOf((row as Record<string, unknown>)[field])])), id: ++last }));

/** What is wrong before anything is sent, in the columns that are shown. The backend knows the rest. */
export const wrongLines = (lines: Line[], columns: LineColumn[]): WrongCell[] => lines.flatMap((line, at) => columns.flatMap(({ field, kind, required, max }): WrongCell[] => {
  const text = textOf(line[field]).trim();
  if (!text) return required ? [{ line: at, field, code: 'NotBlank' }] : [];
  const fits = kind === 'text' || (isAmount(text) && (kind === 'amount' || /^\d{1,7}$/.test(readAmount(text))) && Number(readAmount(text)) <= (max ?? Infinity));
  return fits ? [] : [{ line: at, field, code: 'invalid' }];
}));

/** What the backend refused, by `containers[0].weightKg`. */
export const refusedLines = (name: string, error: unknown): WrongCell[] => (error instanceof ApiFailure ? error.error.fields : []).flatMap(({ name: path, message }) => {
  const [, table, line, field] = /^(\w+)\[(\d+)\]\.(\w+)$/.exec(path) ?? [];
  return table === name && field ? [{ line: Number(line), field, message }] : [];
});
