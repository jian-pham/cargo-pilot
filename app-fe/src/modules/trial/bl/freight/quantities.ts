import { isAmount, readAmount } from '@/common/form/amount';
import { type Line, textOf } from '@/common/gate/lines';
import type { FreightUnit } from '../types';
import type { BlValues } from '../values';

/** What the lines of freight take from the rest of the bill. Weight and volume are empty while nobody knows them. */
export type BillFacts = { customer: string; consignee: string; agent: string; carrier: string; weightKg: string; volumeCbm: string; containers: Line[] };

// Exact, as whole numbers of a hundred millionth: with the numbers of JavaScript 0.1 + 0.2 is 0.30000000000000004.
const ONE = 100_000_000n;
/** Null for what is no amount, such as an empty box. */
function read(text: string): bigint | null {
  if (!isAmount(text)) return null;
  const [whole, part = ''] = readAmount(text).split('.');
  return BigInt(whole + part.padEnd(8, '0'));
}
function show(amount: bigint): string {
  const digits = amount.toString().padStart(9, '0');
  return `${digits.slice(0, -8)}.${digits.slice(-8)}`.replace(/\.?0+$/, '');
}
function sum(lines: Line[], field: string): string {
  const amounts = lines.map((line) => read(textOf(line[field]))).filter((amount) => amount !== null);
  return amounts.length ? show(amounts.reduce((all, one) => all + one)) : '';
}

/** Names without the spaces around them, because lines are compared with them. `summed`: weight and volume are those of the containers, because the bill has no boxes for them. */
export const factsOf = ({ customer, consignee, agent, carrier, weightKg, volumeCbm, containers }: BlValues, summed: boolean): BillFacts => ({
  customer: customer.trim(), consignee: consignee.trim(), agent: agent.trim(), carrier: carrier.trim(), containers,
  weightKg: summed ? sum(containers, 'weightKg') : weightKg, volumeCbm: summed ? sum(containers, 'volumeCbm') : volumeCbm,
});

/** How much of the bill there is in one unit. Empty when that is not known, to be typed. Not for containers: of those it depends on the type. */
export function quantityBy(unit: FreightUnit, { weightKg, volumeCbm }: BillFacts): string {
  const weight = read(weightKg);
  const volume = read(volumeCbm);
  // A ton that was begun counts as a whole one: otherwise 800 kg would be charged nothing.
  if (unit === 'TON') return weight === null ? '' : show(((weight + 1000n * ONE - 1n) / (1000n * ONE)) * ONE);
  if (unit === 'KG') return weight === null ? '' : show(weight);
  if (unit === 'CBM') return volume === null ? '' : show(volume);
  if (unit !== 'REVENUE_TON') return '1';
  // Tons with three decimals are whole kilograms.
  const tons = weight === null ? null : (((weight + ONE / 2n) / ONE) * ONE) / 1000n;
  if (tons === null || volume === null) return tons === null && volume === null ? '' : show((tons ?? volume)!);
  return show(tons > volume ? tons : volume);
}

/** How many containers there are of each type, in their order. Those without a type are under an empty text. */
export function containersByType({ containers }: BillFacts): Map<string, number> {
  const types = new Map<string, number>();
  for (const { type } of containers) types.set(textOf(type).trim(), (types.get(textOf(type).trim()) ?? 0) + 1);
  return types;
}
