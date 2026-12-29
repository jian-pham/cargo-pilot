import type { BillLine } from '../bill/types';

/** An order to try options on. Amounts are texts, because a number here is a double (ADR 0020). */
type Typed = {
  number: string | null; customer: string; city: string | null; port: string | null; taxNumber: string | null; currency: string | null; rate: string | null; note: string | null; lines: BillLine[];
};
export type Order = Typed & {
  id: number; net: string; tax: string; withheld: string; total: string; localTotal: string; localCurrency: string;
  /** How many tasks saving it made. */
  tasks: number;
  /** What it was made with, by the name of the option. */
  choices: Record<string, string>;
  version: number;
};
/** `tried` counts for a new order in the place of what the company chose. */
export type OrderInput = Typed & { id?: number; tried?: Record<string, string>; version: number };
