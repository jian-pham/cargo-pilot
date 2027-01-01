import type { BillLine } from '../bill/types';

/** An order to try options on. Amounts are texts, because a number here is a double (ADR 0020). */
type Typed = {
  number: string | null; customer: string; city: string | null; port: string | null; taxNumber: string | null; currency: string | null; rate: string | null; note: string | null;
};
/** The id stays as long as the line. A new one has none. */
type StoredLine = BillLine & { id: number };
export type SentLine = BillLine & { id: number | null };
/** Issued and cancelled orders cannot be changed any more. */
export type OrderState = 'DRAFT' | 'CONFIRMED' | 'ISSUED' | 'CANCELLED';
/** What can be done with an order besides saving and deleting it, as the backend calls it in the address. */
export type OrderAction = 'confirm' | 'issue' | 'cancel';
export type Order = Typed & {
  id: number; lines: StoredLine[]; state: OrderState; /** Given when it is issued. */ invoiceNumber: string | null; net: string; tax: string; withheld: string; total: string; localTotal: string; localCurrency: string;
  /** How many tasks saving it made. */
  tasks: number;
  /** What it was made with, by the name of the option. */
  choices: Record<string, string>;
  version: number;
};
/** `tried` counts for a new order in the place of what the company chose. */
export type OrderInput = Typed & { lines: SentLine[]; id?: number; tried?: Record<string, string>; version: number };
