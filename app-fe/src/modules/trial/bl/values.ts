import { readAmount } from '@/common/form/amount';
import { type LineColumn, linesOf, textOf } from '@/common/gate/lines';
import type { Bl, BlInput, BlKind, BlTerm, BlText } from './types';

const AMOUNT = { field: 'amount', kind: 'amount', required: true, width: 130 } as const;
const TEXT = { field: 'description', kind: 'text', required: true, most: 200 } as const;
/** The tables of the form. A heading is the text with that name in `demoBl`. */
export const LINE_COLUMNS: Record<'containers' | 'charges' | 'costs', LineColumn[]> = {
  containers: [
    { field: 'number', kind: 'text', required: true, most: 11 },
    { field: 'type', kind: 'text', most: 4, width: 90 },
    { field: 'seal', kind: 'text', most: 20, width: 130 },
    { field: 'packages', kind: 'whole', required: true, width: 110 },
    { field: 'weightKg', kind: 'amount', required: true, width: 130 },
    { field: 'volumeCbm', kind: 'amount', required: true, width: 130 },
  ],
  charges: [TEXT, AMOUNT, { field: 'vatPercent', kind: 'amount', required: true, max: 100, width: 90 }],
  costs: [TEXT, AMOUNT],
};

const TEXTS: BlText[] = [
  'number', 'masterNumber', 'bookingNumber', 'salesPerson', 'shipper', 'consignee', 'notifyParty', 'agent', 'carrier', 'vessel', 'voyage', 'receipt', 'loading', 'discharge', 'delivery', 'departure',
  'arrival', 'weightKg', 'volumeCbm', 'commodity', 'issuedAt', 'issuedOn', 'marks', 'goods',
];
const eachText = <V>(of: (name: BlText) => V) => Object.fromEntries(TEXTS.map((name) => [name, of(name)])) as Record<BlText, V>;

/** What stands in the form. An empty box is an empty text there. */
export const valuesOf = (bl: Bl | null) => ({
  ...eachText((name) => bl?.[name] ?? ''), customer: bl?.customer ?? '', packages: bl?.packages ?? null, kind: (bl?.kind ?? 'ORIGINAL') as string, term: (bl?.term ?? 'PREPAID') as string,
  containers: linesOf(LINE_COLUMNS.containers, bl?.containers), charges: linesOf(LINE_COLUMNS.charges, bl?.charges), costs: linesOf(LINE_COLUMNS.costs, bl?.costs),
});
export type BlValues = ReturnType<typeof valuesOf>;

/** What is sent. An empty box is null, and a percentage that no option asks for is 0. */
export const inputOf = (values: BlValues): BlInput => ({
  ...eachText((name) => (name === 'weightKg' || name === 'volumeCbm' ? readAmount(values[name]) : values[name]) || null),
  customer: values.customer, packages: values.packages, kind: values.kind as BlKind, term: values.term as BlTerm,
  containers: values.containers.map((line) => ({
    number: textOf(line.number), type: textOf(line.type) || null, seal: textOf(line.seal) || null, packages: Number(readAmount(textOf(line.packages))),
    weightKg: readAmount(textOf(line.weightKg)), volumeCbm: readAmount(textOf(line.volumeCbm)),
  })),
  charges: values.charges.map((line) => ({ description: textOf(line.description), amount: readAmount(textOf(line.amount)), vatPercent: readAmount(textOf(line.vatPercent)) || '0' })),
  costs: values.costs.map((line) => ({ description: textOf(line.description), amount: readAmount(textOf(line.amount)) })),
});
