import { isAmount, readAmount } from '@/common/form/amount';
import { type Cells, type Line, textOf } from '@/common/gate/lines';
import type { BlCharge, FreightTable, FreightUnit } from '../types';
import { type BillFacts, containersByType, quantityBy } from './quantities';

/** One table of freight, and what its lines take their values from. */
export type Around = { table: FreightTable; bill: BillFacts; charges: BlCharge[] };

const RATES = { charges: 'sellRate', agentCharges: 'agentRate', costs: 'buyRate' } as const;
/** Who is in a line of a table in which no other line says so. */
const USUAL_PARTY: Record<FreightTable, (bill: BillFacts) => string> = { charges: ({ customer }) => customer, agentCharges: ({ agent }) => agent, costs: () => '' };
/** The party of the last line there, else the usual one. */
export const partyOf = ({ table, bill }: Around, lines: Line[]) => textOf(lines.at(-1)?.party) || USUAL_PARTY[table](bill);

/** What a new line has before anything is typed in it. `above`: the lines over it. */
export function startOf(around: Around, above: Line[]): Cells {
  const last = above.at(-1);
  const copied = (field: string) => textOf(last?.[field]);
  const unit = copied('unit') || 'BILL';
  return {
    unit, currency: copied('currency'), exchangeRate: copied('exchangeRate'), exchangeDay: copied('exchangeDay'),
    quantity: unit === 'CONTAINER' ? '' : last ? copied('quantity') : '1',
    party: around.table === 'charges' ? around.bill.customer : partyOf(around, above),
    ...(around.table === 'agentCharges' ? { term: 'COLLECT', side: copied('side') || 'DEBIT' } : { term: 'PREPAID' }),
  };
}

/** How many containers of a type no other line of the same charge and side has yet. */
function left(type: string, line: Cells, others: Line[], bill: BillFacts): number {
  const same = others.filter((other) => other.unit === 'CONTAINER' && textOf(other.containerType) === type && other.code === line.code && textOf(other.side) === textOf(line.side));
  const charged = same.reduce((sum, { quantity }) => sum + (isAmount(textOf(quantity)) ? Number(readAmount(textOf(quantity))) : 0), 0);
  return Math.max(Math.floor((containersByType(bill).get(type) ?? 0) - charged), 0);
}

/** What else changes in `line`, which `was` another one before `typed` of it were typed or pasted. What was typed itself is not among it, and never filled in again. */
export function filledIn({ table, bill, charges }: Around, line: Line, typed: string[], lines: Line[], was: Line): Cells {
  const filled: Cells = {};
  const now = Object.fromEntries(Object.entries(line).map(([field, value]) => [field, textOf(value)]));
  const put = (cells: Cells) => {
    for (const [field, value] of Object.entries(cells)) if (!typed.includes(field)) now[field] = filled[field] = value;
  };
  const others = lines.filter((other) => other !== line);

  const charge = typed.includes('code') ? charges.find(({ code }) => code === now.code) : undefined;
  if (charge) {
    put({ name: charge.name, rate: charge[RATES[table]], unit: bill.containers.length ? charge.containerUnit : charge.looseUnit, ...(table === 'charges' && { vatPercent: charge.vatPercent }) });
  }
  const byContainer = now.unit === 'CONTAINER';
  if (charge || typed.includes('unit')) {
    const firstLeft = () => [...containersByType(bill).keys()].find((type) => type && left(type, now, others, bill) > 0) ?? '';
    const type = !byContainer ? '' : typed.includes('containerType') ? now.containerType! : firstLeft();
    put({ containerType: type });
    if (now.unit) put({ quantity: !byContainer ? quantityBy(now.unit as FreightUnit, bill) : type && String(left(type, now, others, bill)) });
  } else if (typed.includes('containerType') && byContainer && now.containerType) put({ quantity: String(left(now.containerType, now, others, bill)) });

  // They are those of the currency before. A pasted cell can have the same one as before.
  if (now.currency !== textOf(was.currency)) put({ exchangeRate: '', exchangeDay: '' });

  // Only between these two. Anybody else was typed, and stays.
  if (table === 'charges' && typed.includes('term') && ['', bill.customer, bill.agent].includes((now.party ?? '').trim())) {
    if (now.term === 'PREPAID') put({ party: bill.customer });
    if (now.term === 'COLLECT') put({ party: bill.agent });
  }
  return filled;
}
