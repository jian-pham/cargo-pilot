/** Weights, volumes and amounts are texts, because a number here is a double (ADR 0020). */
export type Container = { number: string; type: string | null; seal: string | null; packages: number; weightKg: string; volumeCbm: string };
/** What the customer is charged. */
export type Charge = { description: string; amount: string; vatPercent: string };
/** What is owed to somebody, such as the carrier. */
export type Cost = { description: string; amount: string };
export type BlKind = 'ORIGINAL' | 'SURRENDERED' | 'SEAWAY';
export type BlTerm = 'PREPAID' | 'COLLECT';

export type BlText = 'number' | 'masterNumber' | 'bookingNumber' | 'salesPerson' | 'shipper' | 'consignee' | 'notifyParty' | 'agent' | 'carrier' | 'vessel' | 'voyage' | 'receipt' | 'loading'
  | 'discharge' | 'delivery' | 'departure' | 'arrival' | 'weightKg' | 'volumeCbm' | 'commodity' | 'issuedAt' | 'issuedOn' | 'marks' | 'goods';
type Typed = Record<BlText, string | null> & { customer: string; packages: number | null; kind: BlKind | null; term: BlTerm | null };

/** A bill of lading to try options on. It is no design of a shipment. */
export type Bl = Typed & {
  id: number; containers: Container[]; charges: Charge[]; costs: Cost[]; receivable: string; tax: string; payable: string; profit: string; currency: string;
  /** What it was made with, by the name of the option. */
  choices: Record<string, string>;
  version: number;
};
export type BlInput = Typed & { containers: Container[]; charges: Charge[]; costs: Cost[]; tried?: Record<string, string>; version: number };
