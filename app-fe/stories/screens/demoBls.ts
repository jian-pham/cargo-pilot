import type { Backend } from '../../.storybook/screens/backend';
import type { LogicOption } from '@/common/logic/types';
import type { AppContext } from '@/modules/platform/types';
import type { Bl } from '@/modules/trial/bl/types';
import { BACKEND as SHARED, CONTEXT, ok } from './data';

export const CHOICES = { 'bl.number': 'TYPED', 'bl.parties': 'TYPED', 'bl.customs': 'FREE', 'bl.dates': 'FREE', 'bl.totals': 'TYPED', 'bl.most-packages': '1000', 'bl.tax': 'VAT', 'bl.kind': 'ALL', 'bl.delete': 'ALLOWED', 'bl.next': 'STAY', 'bl.parts': 'ALL' };
const option = (name: string, label: string, choices: Record<string, string>): LogicOption =>
  ({ name, label, help: 'What this option changes, and where.', programs: [], min: null, max: null, initial: Object.keys(choices)[0]!, value: null, choices: Object.entries(choices).map(([value, text]) => ({ value, label: text })) });
const OPTIONS = [
  option('bl.number', 'Number of a bill of lading', { TYPED: 'Typed by the user', GIVEN: 'Given by the system' }),
  option('bl.totals', 'Packages, weight and volume', { TYPED: 'Typed by the user', CONTAINERS: 'Added up from the containers' }),
  option('bl.parts', 'Parts of the page', { ALL: 'All', SHORT: 'Without marks, costs and profit' }),
];
export const bl = (id: number, customer: string, more: Partial<Bl> = {}): Bl => ({
  id, number: `HBL-0000${id}`, masterNumber: 'MBL-778', bookingNumber: 'BK-1204', salesPerson: 'Kim Tran', customer, shipper: customer, consignee: 'Nordic Timber', notifyParty: null, agent: 'Harbour Agents',
  carrier: 'Blue Line', vessel: 'Ever Calm', voyage: '021E', receipt: 'Hanoi', loading: 'Hai Phong', discharge: 'Vancouver', delivery: 'Calgary', departure: '2027-01-12', arrival: '2027-02-03',
  commodity: 'Furniture', packages: 15, weightKg: '150.25', volumeCbm: '3.125', kind: 'ORIGINAL', term: 'PREPAID', issuedAt: 'Hai Phong', issuedOn: '2027-01-12', marks: 'NORDIC\n1-15', goods: '15 cartons of wooden chairs',
  containers: [{ number: 'TCLU1234567', type: '40HC', seal: 'S-100', packages: 10, weightKg: '100.25', volumeCbm: '2' }, { number: 'TCLU7654321', type: '20GP', seal: null, packages: 5, weightKg: '50', volumeCbm: '1.125' }],
  charges: [{ description: 'Ocean freight', amount: '1000.00', vatPercent: '10' }], costs: [{ description: 'Carrier', amount: '700.00' }],
  receivable: '1000.00', tax: '100.00', payable: '700.00', profit: '300.00', currency: 'CAD', choices: CHOICES, version: 0, ...more,
});
/** `may`: the rights on this screen. */
export const contextOf = (...may: string[]): AppContext => ({
  ...CONTEXT, programs: [...CONTEXT.programs, {
    code: 'ACC_OPR_DBL', name: 'Option demo: bill of lading', area: { code: 'ACC', name: 'Accounting' }, group: { code: 'OPR', name: 'Operation' },
    controls: may.map((code) => ({ code: `demo-bl:${code}`, name: code })),
  }],
});
export const chosen = (choices: Record<string, string>) => ok({ ...CHOICES, ...choices });

export const BACKEND: Backend = {
  ...SHARED,
  'GET /context': ok(contextOf('read', 'write')),
  'GET /options/choices': ok(CHOICES),
  'GET /demo-bls/options': ok(OPTIONS),
  'GET /demo-bls': ok([bl(2, 'Eastgate Trading'), bl(1, 'Delta Freight')], { page: 0, size: 50, total: 2 }),
  'GET /demo-bls/1': ok(bl(1, 'Delta Freight')),
};
