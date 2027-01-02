import { type Cells, type Line, textOf } from '@/common/gate/lines';
import type { BlFee, FreightSide } from '../types';
import { type Around, filledIn, partyOf, startOf } from './fill';
import { containersByType } from './quantities';

/** Lines that a button makes, one after the other, each as if the cells in `typed` had been typed into a new line. */
function typedOneByOne(around: Around, lines: Line[], typed: Cells[]): Cells[] {
  const all = [...lines];
  return typed.map((cells) => {
    const start = startOf(around, all) as unknown as Line;
    const line: Line = { ...start, ...cells };
    const made = { ...line, ...filledIn(around, line, Object.keys(cells), all, start) };
    all.push(made);
    return made as unknown as Cells;
  });
}

/** The usual charges that a table does not have yet. With a `party`, those that this one does not have yet. */
export function usualLines(around: Around, lines: Line[], party?: string): Cells[] {
  const has = (code: string) => lines.some((line) => line.code === code && (party === undefined || textOf(line.party).trim() === party));
  const missing = around.charges.filter(({ code, usual, tables }) => usual && tables.includes(around.table) && !has(code));
  return typedOneByOne(around, lines, missing.map(({ code }) => ({ code, ...(party !== undefined && { party }) })));
}

/** A fee for each type of container with their number, or by m³ when there are none. What is there already is not added again. */
export function feeLines(around: Around, lines: Line[], fee: BlFee): Cells[] {
  const charge = around.charges.find((one) => one.fee === fee && one.tables.includes(around.table));
  if (!charge) return [];
  const { code } = charge;
  const there = lines.filter((line) => line.code === code);
  const types = [...containersByType(around.bill)].filter(([type]) => !there.some(({ containerType }) => textOf(containerType) === type));
  const typed = around.bill.containers.length
    ? types.map(([containerType, count]) => ({ code, unit: 'CONTAINER', containerType, quantity: String(count) }))
    : there.length ? [] : [{ code, unit: 'CBM' }];
  return typedOneByOne(around, lines, typed);
}

/** Lines of one table for another one, `around` being the other, and the charges that it does not have. */
export function copiedLines(around: Around, ticked: Line[], lines: Line[], side?: FreightSide): { made: Cells[]; leftOut: string[] } {
  const party = partyOf(around, lines);
  const chargeOf = (line: Line) => around.charges.find(({ code }) => code === line.code);
  const fits = (line: Line) => chargeOf(line)?.tables.includes(around.table) ?? true;
  const made = ticked.filter(fits).map((line) => {
    const { code, name, unit, containerType, term, currency, rate, quantity, exchangeRate, exchangeDay } = line;
    const cells = { code, name, unit, containerType, term, currency, rate, quantity, exchangeRate, exchangeDay, party, ...(side && { side }), ...(around.table === 'charges' && { vatPercent: chargeOf(line)?.vatPercent ?? '' }) };
    return cells as Cells;
  });
  return { made, leftOut: [...new Set(ticked.filter((line) => !fits(line)).map(({ code }) => textOf(code)))] };
}
