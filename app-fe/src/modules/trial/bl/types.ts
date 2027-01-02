/** Weights, volumes and amounts are texts, because a number here is a double (ADR 0020). */
export type Container = { number: string; type: string | null; seal: string | null; packages: number; weightKg: string; volumeCbm: string };
export type BlKind = 'ORIGINAL' | 'SURRENDERED' | 'SEAWAY';
export type BlTerm = 'PREPAID' | 'COLLECT';

/** Account receivable, debit/credit with the agent, and account payable. */
export type FreightTable = 'charges' | 'agentCharges' | 'costs';
export type FreightSide = 'DEBIT' | 'CREDIT';
export type FreightUnit = 'BILL' | 'CONTAINER' | 'CBM' | 'KG' | 'TON' | 'REVENUE_TON' | 'TRUCK';
/** A line of any of the three tables. `side` is only in Debit/Credit, and `vatPercent` only in what the customer is charged. */
export type FreightInput = {
  code: string; name: string; party: string | null; side: FreightSide | null; unit: FreightUnit; containerType: string | null; term: BlTerm | null; currency: string | null; rate: string; quantity: string;
  exchangeRate: string | null; exchangeDay: string | null; vatPercent: string | null;
};
export type FreightLine = FreightInput & { amount: string | null; /** In the currency of the company. */ localAmount: string | null };
/** What can be charged, and what it fills in. */
export type BlCharge = {
  code: string; name: string; /** When the bill has containers. */ containerUnit: FreightUnit; /** When it has none. */ looseUnit: FreightUnit;
  sellRate: string; agentRate: string; buyRate: string; vatPercent: string; tables: FreightTable[]; usual: boolean; /** What a button of its own adds. */ fee: BlFee | null;
};
export type BlFee = 'PORT' | 'TRUCK';

export type BlText = 'number' | 'masterNumber' | 'bookingNumber' | 'salesPerson' | 'shipper' | 'consignee' | 'notifyParty' | 'agent' | 'carrier' | 'vessel' | 'voyage' | 'receipt' | 'loading'
  | 'discharge' | 'delivery' | 'departure' | 'arrival' | 'weightKg' | 'volumeCbm' | 'commodity' | 'issuedAt' | 'issuedOn' | 'marks' | 'goods';
type Typed = Record<BlText, string | null> & { customer: string; packages: number | null; kind: BlKind | null; term: BlTerm | null };

/** A bill of lading to try options on. It is no design of a shipment. */
export type Bl = Typed & Record<FreightTable, FreightLine[]> & {
  id: number; containers: Container[]; receivable: string; tax: string; agentBalance: string; payable: string; profit: string; currency: string;
  /** Those that count for it, by the name of the option. */
  choices: Record<string, string>;
  version: number;
};
export type BlInput = Typed & Record<FreightTable, FreightInput[]> & { containers: Container[] };
