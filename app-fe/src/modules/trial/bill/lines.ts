import { ApiFailure } from '@/common/api/http';
import { isAmount, requiredAmount } from './amount';
import type { Bill, BillLine } from './types';

/** `id` is only for the table, which needs a key for each row. */
export type EditedLine = BillLine & { id: number };
type LineField = keyof BillLine;
/** `code` is a key of `fieldErrors`, for what we found ourselves. */
type WrongCell = { line: number; field: LineField; code?: 'NotBlank' | 'invalid'; message?: string };

export const MOST_LINES = 50;
let last = 0;
export const emptyLine = (): EditedLine => ({ id: ++last, description: '', amount: '', vatPercent: '' });
/** A new bill starts with one empty line to type in. */
export const linesOf = (bill: Pick<Bill, 'lines'> | null): EditedLine[] => (bill ? bill.lines.map((line) => ({ ...line, id: ++last })) : [emptyLine()]);

/** What is wrong before anything is sent. `hasPercent` is false where an option hides the VAT. The backend knows the rest, such as the decimals of the currency. */
export const wrongLines = (lines: EditedLine[], hasPercent = true): WrongCell[] => lines.flatMap((one, line) => [
  ...(one.description.trim() ? [] : [{ line, field: 'description', code: 'NotBlank' } as const]),
  ...(hasPercent ? ['amount', 'vatPercent'] as const : ['amount'] as const).flatMap((field) => {
    const code = requiredAmount({ value: one[field] }) as WrongCell['code'] ?? (field === 'vatPercent' && isAmount(one[field]) && Number(one[field]) > 100 ? 'invalid' : undefined);
    return code ? [{ line, field, code }] : [];
  }),
]);

/** What the backend refused, by `lines[0].amount`. */
export const refusedLines = (error: unknown): WrongCell[] => (error instanceof ApiFailure ? error.error.fields : []).flatMap(({ name, message }) => {
  const [, line, field] = /^lines\[(\d+)\]\.(description|amount|vatPercent)$/.exec(name) ?? [];
  return field ? [{ line: Number(line), field: field as LineField, message }] : [];
});
