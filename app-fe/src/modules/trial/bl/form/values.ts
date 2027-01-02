import { readAmount } from '@/common/form/amount';
import { type Line, type LineColumn, linesOf, textOf } from '@/common/gate/lines';
import type { Bl, BlInput, BlKind, BlTerm, BlText, FreightInput, FreightTable } from '../types';

/** The columns of one table of freight. Their headings are in `freight` of `demoBl`, because `term` is a box of the form too. */
function freight(table: FreightTable): LineColumn[] {
  const group: string = table;
  const columns: LineColumn[] = [
    { field: 'code', kind: 'choice', search: true, required: true, width: 90, group: 'freight.freightCode' },
    { field: 'name', kind: 'text', required: true, most: 200, width: 170, group: 'freight.freightCode' },
    { field: 'party', kind: 'text', most: 100, width: 170 },
    ...(table === 'agentCharges' ? [{ field: 'side', kind: 'choice', required: true, width: 90 } as const] : []),
    { field: 'unit', kind: 'choice', required: true, width: 90 },
    { field: 'containerType', kind: 'text', most: 4, width: 90, dependsOn: ['unit'] },
    { field: 'term', kind: 'choice', width: 64 },
    { field: 'currency', kind: 'choice', search: true, width: 100 },
    { field: 'rate', kind: 'amount', required: true, width: 110 },
    { field: 'quantity', kind: 'amount', required: true, width: 90, dependsOn: ['unit', 'containerType'] },
    { field: 'amount', kind: 'amount', worked: true, width: 120 },
    ...(table === 'charges' ? [{ field: 'vatPercent', kind: 'amount', required: true, max: 100, width: 90 } as const] : []),
    { field: 'exchangeRate', kind: 'amount', width: 100, group, dependsOn: ['currency'] },
    { field: 'exchangeDay', kind: 'day', width: 130, group, dependsOn: ['currency'] },
    { field: 'localAmount', kind: 'amount', worked: true, width: 130, group },
  ];
  return columns.map((column) => ({ ...column, text: `freight.${column.field}` }));
}
/** The tables of the form. */
export const LINE_COLUMNS: Record<'containers' | FreightTable, LineColumn[]> = {
  containers: [
    { field: 'number', kind: 'text', required: true, most: 11 },
    { field: 'type', kind: 'text', most: 4, width: 90 },
    { field: 'seal', kind: 'text', most: 20, width: 130 },
    { field: 'packages', kind: 'whole', required: true, width: 110 },
    { field: 'weightKg', kind: 'amount', required: true, width: 130 },
    { field: 'volumeCbm', kind: 'amount', required: true, width: 130 },
  ],
  charges: freight('charges'), agentCharges: freight('agentCharges'), costs: freight('costs'),
};

const TEXTS: BlText[] = [
  'number', 'masterNumber', 'bookingNumber', 'salesPerson', 'shipper', 'consignee', 'notifyParty', 'agent', 'carrier', 'vessel', 'voyage', 'receipt', 'loading', 'discharge', 'delivery', 'departure',
  'arrival', 'weightKg', 'volumeCbm', 'commodity', 'issuedAt', 'issuedOn', 'marks', 'goods',
];
const eachText = <V>(of: (name: BlText) => V) => Object.fromEntries(TEXTS.map((name) => [name, of(name)])) as Record<BlText, V>;

/** What stands in the form. An empty box is an empty text there. */
export const valuesOf = (bl: Bl | null) => ({
  ...eachText((name) => bl?.[name] ?? ''), customer: bl?.customer ?? '', packages: bl?.packages ?? null, kind: (bl?.kind ?? 'ORIGINAL') as string, term: (bl?.term ?? 'PREPAID') as string,
  containers: linesOf(LINE_COLUMNS.containers, bl?.containers), charges: linesOf(LINE_COLUMNS.charges, bl?.charges), agentCharges: linesOf(LINE_COLUMNS.agentCharges, bl?.agentCharges),
  costs: linesOf(LINE_COLUMNS.costs, bl?.costs),
});
export type BlValues = ReturnType<typeof valuesOf>;

/** A line of freight without what the backend works out. An empty cell, and one that its table does not have, is null. */
function freightOf(line: Line): FreightInput {
  const text = (field: keyof FreightInput) => textOf(line[field]).trim() || null;
  const amount = (field: keyof FreightInput) => readAmount(textOf(line[field])) || null;
  return {
    code: text('code'), name: text('name'), party: text('party'), side: text('side'), unit: text('unit'), containerType: text('containerType'), term: text('term'), currency: text('currency'),
    rate: amount('rate'), quantity: amount('quantity'), exchangeRate: amount('exchangeRate'), exchangeDay: text('exchangeDay'), vatPercent: amount('vatPercent'),
  } as FreightInput;
}

/** What is sent. An empty box is null. */
export const inputOf = (values: BlValues): BlInput => ({
  ...eachText((name) => (name === 'weightKg' || name === 'volumeCbm' ? readAmount(values[name]) : values[name]) || null),
  customer: values.customer, packages: values.packages, kind: values.kind as BlKind, term: values.term as BlTerm,
  containers: values.containers.map((line) => ({
    number: textOf(line.number), type: textOf(line.type) || null, seal: textOf(line.seal) || null, packages: Number(readAmount(textOf(line.packages))),
    weightKg: readAmount(textOf(line.weightKg)), volumeCbm: readAmount(textOf(line.volumeCbm)),
  })),
  charges: values.charges.map(freightOf), agentCharges: values.agentCharges.map(freightOf), costs: values.costs.map(freightOf),
});
