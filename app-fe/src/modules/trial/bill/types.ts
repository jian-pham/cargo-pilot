export type VatWay = 'BY_HAND' | 'ONE_LINE' | 'PER_RATE';
export type RateDateFrom = 'BILL_DATE' | 'DEPARTURE_DATE';
/** Amounts are texts, because a number here is a double (ADR 0020). */
export type BillLine = { description: string; amount: string; vatPercent: string };
/** `percent` is null when the line is about more than one, or was typed. */
export type VatLine = { percent: string | null; base: string | null; amount: string };

type Typed = { number: string; customerId: number; billDate: string; departureDate: string | null; currency: string; rate: string; lines: BillLine[] };
export type Bill = Typed & {
  id: number; customerCode: string | null; customerName: string | null; rateDateFrom: RateDateFrom; rateDate: string; vatWay: VatWay; vatLines: VatLine[];
  net: string; vat: string; total: string; localTotal: string; localCurrency: string; version: number;
};
/** What is left out is null: the rate in the currency of the company, and VAT unless it is typed. */
export type BillInput = Omit<Typed, 'currency' | 'rate'> & { currency: string | null; rate: string | null; vat: string | null; version: number };
/** What counts for a new bill. A saved one keeps its own. */
export type BillStart = { vatWay: VatWay; rateDateFrom: RateDateFrom; localCurrency: string };
/** Active ones only. */
export type CustomerChoice = { id: number; code: string; name: string };
