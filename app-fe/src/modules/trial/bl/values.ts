import { readAmount } from '../bill/amount';
import { linesOf, textOf } from './lines';
import type { Bl, BlInput, BlKind, BlTerm, BlText } from './types';

const TEXTS: BlText[] = [
  'number', 'masterNumber', 'bookingNumber', 'salesPerson', 'shipper', 'consignee', 'notifyParty', 'agent', 'carrier', 'vessel', 'voyage', 'receipt', 'loading', 'discharge', 'delivery', 'departure',
  'arrival', 'weightKg', 'volumeCbm', 'commodity', 'issuedAt', 'issuedOn', 'marks', 'goods',
];
const eachText = <V>(of: (name: BlText) => V) => Object.fromEntries(TEXTS.map((name) => [name, of(name)])) as Record<BlText, V>;

/** What stands in the form. An empty box is an empty text there. */
export const valuesOf = (bl: Bl | null) => ({
  ...eachText((name) => bl?.[name] ?? ''), customer: bl?.customer ?? '', packages: bl?.packages ?? null, kind: (bl?.kind ?? 'ORIGINAL') as string, term: (bl?.term ?? 'PREPAID') as string,
  containers: linesOf('containers', bl?.containers), charges: linesOf('charges', bl?.charges), costs: linesOf('costs', bl?.costs),
});
export type BlValues = ReturnType<typeof valuesOf>;

/** What is sent. An empty box is null, and a percentage that no option asks for is 0. */
export const inputOf = (values: BlValues): Omit<BlInput, 'version'> => ({
  ...eachText((name) => (name === 'weightKg' || name === 'volumeCbm' ? readAmount(values[name]) : values[name]) || null),
  customer: values.customer, packages: values.packages, kind: values.kind as BlKind, term: values.term as BlTerm,
  containers: values.containers.map((line) => ({
    number: textOf(line.number), type: textOf(line.type) || null, seal: textOf(line.seal) || null, packages: Number(readAmount(textOf(line.packages))),
    weightKg: readAmount(textOf(line.weightKg)), volumeCbm: readAmount(textOf(line.volumeCbm)),
  })),
  charges: values.charges.map((line) => ({ description: textOf(line.description), amount: readAmount(textOf(line.amount)), vatPercent: readAmount(textOf(line.vatPercent)) || '0' })),
  costs: values.costs.map((line) => ({ description: textOf(line.description), amount: readAmount(textOf(line.amount)) })),
});
