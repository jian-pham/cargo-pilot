import { ApiFailure } from '@/common/api/http';
import { isAmount, readAmount } from '../bill/amount';

/** A row of a table in the form: its cells as they were typed. `id` is only for the table, which needs a key for each row. */
export type Line = { id: number; [field: string]: string | number };
/** A column, by a field of the line. Its heading is the text with that name in `demoBl`. */
export type LineColumn = { field: string; kind: 'text' | 'amount' | 'whole'; required?: boolean; /** Letters of a text. */ most?: number; /** The largest number. */ max?: number; width?: number };
/** `code` is a key of `fieldErrors`, for what we found ourselves. */
export type WrongCell = { line: number; field: string; code?: 'NotBlank' | 'invalid'; message?: string };
export type LineTableName = 'containers' | 'charges' | 'costs';

export const MOST_LINES = 50;
export const LINE_COLUMNS: Record<LineTableName, LineColumn[]> = {
  containers: [
    { field: 'number', kind: 'text', required: true, most: 11 },
    { field: 'type', kind: 'text', most: 4, width: 90 },
    { field: 'seal', kind: 'text', most: 20, width: 130 },
    { field: 'packages', kind: 'whole', required: true, width: 110 },
    { field: 'weightKg', kind: 'amount', required: true, width: 130 },
    { field: 'volumeCbm', kind: 'amount', required: true, width: 130 },
  ],
  charges: [
    { field: 'description', kind: 'text', required: true, most: 200 },
    { field: 'amount', kind: 'amount', required: true, width: 130 },
    { field: 'vatPercent', kind: 'amount', required: true, max: 100, width: 90 },
  ],
  costs: [
    { field: 'description', kind: 'text', required: true, most: 200 },
    { field: 'amount', kind: 'amount', required: true, width: 130 },
  ],
};

let last = 0;
export const textOf = (value: unknown) => String(value ?? '');
export const emptyLine = (columns: LineColumn[]): Line => ({ ...Object.fromEntries(columns.map(({ field }) => [field, ''])), id: ++last });
/** What the backend has, as it stands in the cells. */
export const linesOf = (name: LineTableName, rows: object[] = []): Line[] => rows.map((row) => (
  { ...Object.fromEntries(LINE_COLUMNS[name].map(({ field }) => [field, textOf((row as Record<string, unknown>)[field])])), id: ++last }));

/** What is wrong before anything is sent, in the columns that are shown. The backend knows the rest. */
export const wrongLines = (lines: Line[], columns: LineColumn[]): WrongCell[] => lines.flatMap((line, at) => columns.flatMap(({ field, kind, required, max }): WrongCell[] => {
  const text = textOf(line[field]).trim();
  if (!text) return required ? [{ line: at, field, code: 'NotBlank' }] : [];
  const fits = kind === 'text' || (isAmount(text) && (kind === 'amount' || /^\d{1,7}$/.test(readAmount(text))) && Number(readAmount(text)) <= (max ?? Infinity));
  return fits ? [] : [{ line: at, field, code: 'invalid' }];
}));

/** What the backend refused, by `containers[0].weightKg`. */
export const refusedLines = (name: LineTableName, error: unknown): WrongCell[] => (error instanceof ApiFailure ? error.error.fields : []).flatMap(({ name: path, message }) => {
  const [, table, line, field] = /^(\w+)\[(\d+)\]\.(\w+)$/.exec(path) ?? [];
  return table === name && field ? [{ line: Number(line), field, message }] : [];
});
