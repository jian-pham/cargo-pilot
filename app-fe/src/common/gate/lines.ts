import { ApiFailure } from '@/common/api/failure';
import { isAmount, readAmount } from '@/common/form/amount';
import { toDay } from '@/common/form/date';

/** A row of a table in the form: its cells as they were typed. `id` is only for the table, which needs a key for each row. */
export type Line = { id: number; [field: string]: string | number };
/** Some cells of a line, by their fields. */
export type Cells = Record<string, string>;
/** A column, by a field of the line. */
export type LineColumn = {
  field: string;
  /** A `choice` is one of the `choices` that the screen gives its table. For a `text` they are only suggestions. */
  kind: 'text' | 'amount' | 'whole' | 'choice' | 'day';
  required?: boolean; /** Letters of a text. */ most?: number; /** The largest number. */ max?: number; width?: number;
  /** Its heading is the text with this name in the file of the gate. Without it, the one with the name of the field. */
  text?: string;
  /** The same for a heading over this column and its neighbours with the same one. */
  group?: string;
  /** A choice that is found by typing. The cell shows only its value, and the list its name too. */
  search?: true;
  /** Worked out by the backend: only read, and empty from the moment when something in its line changes until it is saved. */
  worked?: true;
  /** Other cells of the line by which this one is right or wrong: what the backend refused here is not said any more when one of them was changed. A `worked` one depends on all that are typed. */
  dependsOn?: string[];
};
export type LineChoice = { value: string; label: string };
/** What the columns offer, by field. A function where that depends on what stands elsewhere. */
export type LineChoices = Record<string, LineChoice[] | (() => LineChoice[])>;
/** `code` is a key of `fieldErrors`, for what we found ourselves. */
export type WrongCell = { line: number; field: string; code?: 'NotBlank' | 'invalid' | 'date'; message?: string };

export const MOST_LINES = 50;

/** The fields by which a cell of this column is right or wrong, besides itself. */
export const causesOf = ({ worked, dependsOn = [] }: LineColumn, columns: LineColumn[]) => (worked ? columns.filter((column) => !column.worked).map(({ field }) => field) : dependsOn);

let last = 0;
export const textOf = (value: unknown) => String(value ?? '');
export const emptyLine = (columns: LineColumn[]): Line => ({ ...Object.fromEntries(columns.map(({ field }) => [field, ''])), id: ++last });
/** What the backend has, as it stands in the cells. */
export const linesOf = (columns: LineColumn[], rows: object[] = []): Line[] => rows.map((row) => (
  { ...Object.fromEntries(columns.map(({ field }) => [field, textOf((row as Record<string, unknown>)[field])])), id: ++last }));

function fits({ field, kind, max }: LineColumn, text: string, choices: LineChoices) {
  if (kind === 'text') return true;
  if (kind === 'day') return toDay(text) !== undefined;
  const offered = choices[field];
  if (kind === 'choice') return !Array.isArray(offered) || offered.some(({ value }) => value === text);
  return isAmount(text) && (kind === 'amount' || /^\d{1,7}$/.test(readAmount(text))) && Number(readAmount(text)) <= (max ?? Infinity);
}

/** What is wrong before anything is sent, in the columns that are shown. The backend knows the rest. */
export const wrongLines = (lines: Line[], columns: LineColumn[], choices: LineChoices = {}): WrongCell[] => lines.flatMap((line, at) => columns.flatMap((column): WrongCell[] => {
  const { field, kind, required, worked } = column;
  const text = textOf(line[field]).trim();
  if (worked) return [];
  if (!text) return required ? [{ line: at, field, code: 'NotBlank' }] : [];
  return fits(column, text, choices) ? [] : [{ line: at, field, code: kind === 'day' ? 'date' : 'invalid' }];
}));

/** What the backend refused, by `containers[0].weightKg`. */
export const refusedLines = (name: string, error: unknown): WrongCell[] => (error instanceof ApiFailure ? error.error.fields : []).flatMap(({ name: path, message }) => {
  const [, table, line, field] = /^(\w+)\[(\d+)\]\.(\w+)$/.exec(path) ?? [];
  return table === name && field ? [{ line: Number(line), field, message }] : [];
});
