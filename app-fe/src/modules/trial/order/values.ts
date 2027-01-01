import { readAmount } from '@/common/form/amount';
import type { EditedLine } from '../bill/lines';
import type { Order, OrderInput, SentLine } from './types';

type Values = Record<'customer', string> & Record<'number' | 'city' | 'port' | 'taxNumber' | 'currency' | 'rate' | 'note', string | null> & { lines: SentLine[] };

/** What is sent of an order, typed in a form or in the table. An empty box is null, and a percentage that no option asks for is 0. */
export const inputOf = ({ number, customer, city, port, taxNumber, currency, rate, note, lines }: Values): Omit<OrderInput, 'version'> => ({
  number: number || null, customer, city: city || null, port: port || null, taxNumber: taxNumber || null, currency: currency || null, rate: readAmount(rate ?? '') || null, note: note || null,
  lines: lines.map(({ id, description, amount, vatPercent }) => ({ id, description, amount: readAmount(amount), vatPercent: readAmount(vatPercent) || '0' })),
});

/** The lines of a form as they are sent: with the id that the backend knows, not the key of the row. */
export const sentLines = (lines: EditedLine[]): SentLine[] => lines.map(({ stored, ...line }) => ({ ...line, id: stored ?? null }));

export const valuesOf = (order: Order | null, lines: EditedLine[]) => ({
  number: order?.number ?? '', customer: order?.customer ?? '', city: order?.city ?? '', port: order?.port ?? '', taxNumber: order?.taxNumber ?? '',
  currency: order?.currency ?? '', rate: order?.rate ?? '', note: order?.note ?? '', lines,
});
