import type { Backend } from '../../.storybook/screens/backend';
import type { LogicOption } from '@/common/logic/types';
import type { AppContext } from '@/modules/platform/types';
import type { Bl, BlCharge, FreightLine } from '@/modules/trial/bl/types';
import { BACKEND as SHARED, CONTEXT, ok } from './data';

export const CHOICES = { 'bl.number': 'TYPED', 'bl.parties': 'TYPED', 'bl.customs': 'FREE', 'bl.dates': 'FREE', 'bl.totals': 'TYPED', 'bl.most-packages': '1000', 'bl.tax': 'VAT', 'bl.currencies': 'ANY', 'bl.containers-charged': 'FREE', 'bl.zero-lines': 'FREE', 'bl.fees': 'PORT_AND_TRUCK', 'bl.kind': 'ALL', 'bl.delete': 'ALLOWED', 'bl.next': 'STAY', 'bl.parts': 'ALL' };
const option = (name: string, label: string, choices: Record<string, string>): LogicOption =>
  ({ name, label, help: 'What this option changes, and where.', programs: [], min: null, max: null, initial: Object.keys(choices)[0]!, value: null, choices: Object.entries(choices).map(([value, text]) => ({ value, label: text })) });
export const TAX = option('bl.tax', 'Tax on the charges', { NONE: 'None', VAT: 'VAT' });
const OPTIONS = [
  option('bl.number', 'Number of a bill of lading', { TYPED: 'Typed by the user', GIVEN: 'Given by the system' }),
  option('bl.totals', 'Packages, weight and volume', { TYPED: 'Typed by the user', CONTAINERS: 'Added up from the containers' }),
  option('bl.parts', 'Parts of the page', { ALL: 'All', SHORT: 'Without marks, costs and profit' }),
];
const charge = (code: string, name: string, more: Partial<BlCharge> = {}): BlCharge => ({
  code, name, containerUnit: 'BILL', looseUnit: 'BILL', sellRate: '0', agentRate: '0', buyRate: '0', vatPercent: '10', tables: ['charges', 'agentCharges', 'costs'], usual: false, fee: null, ...more,
});
/** As the backend has them, but fewer. */
export const CHARGES = [
  charge('OFR', 'Ocean freight', { containerUnit: 'CONTAINER', looseUnit: 'REVENUE_TON', sellRate: '1450', agentRate: '1300', buyRate: '1200', vatPercent: '0', usual: true }),
  charge('THC', 'Terminal handling', { containerUnit: 'CONTAINER', looseUnit: 'REVENUE_TON', sellRate: '180', agentRate: '160', buyRate: '150', usual: true }),
  charge('DOC', 'Documents', { sellRate: '45', buyRate: '25', tables: ['charges', 'costs'], usual: true }),
  charge('HDL', 'Handling', { sellRate: '75', agentRate: '50', buyRate: '40', usual: true }),
  charge('PPF', 'Port fee', { containerUnit: 'CONTAINER', looseUnit: 'CBM', sellRate: '40', agentRate: '36', buyRate: '34', fee: 'PORT' }),
  charge('CTF', 'Truck fee', { containerUnit: 'CONTAINER', looseUnit: 'CBM', buyRate: '20', tables: ['costs'], fee: 'TRUCK' }),
];
export const line = (code: string, name: string, more: Partial<FreightLine> = {}): FreightLine => ({
  code, name, party: 'Delta Freight', side: null, unit: 'BILL', containerType: null, term: 'PREPAID', currency: 'USD', rate: '0', quantity: '1', exchangeRate: '1.35', exchangeDay: '2027-01-12', vatPercent: null,
  amount: null, localAmount: null, ...more,
});
export const bl = (id: number, customer: string, more: Partial<Bl> = {}): Bl => ({
  id, number: `HBL-0000${id}`, masterNumber: 'MBL-778', bookingNumber: 'BK-1204', salesPerson: 'Kim Tran', customer, shipper: customer, consignee: 'Nordic Timber', notifyParty: null, agent: 'Harbour Agents',
  carrier: 'Blue Line', vessel: 'Ever Calm', voyage: '021E', receipt: 'Hanoi', loading: 'Hai Phong', discharge: 'Vancouver', delivery: 'Calgary', departure: '2027-01-12', arrival: '2027-02-03',
  commodity: 'Furniture', packages: 15, weightKg: '150.25', volumeCbm: '3.125', kind: 'ORIGINAL', term: 'PREPAID', issuedAt: 'Hai Phong', issuedOn: '2027-01-12', marks: 'NORDIC\n1-15', goods: '15 cartons of wooden chairs',
  containers: [{ number: 'TCLU1234567', type: '40HC', seal: 'S-100', packages: 10, weightKg: '100.25', volumeCbm: '2' }, { number: 'TCLU7654321', type: '20GP', seal: null, packages: 5, weightKg: '50', volumeCbm: '1.125' }],
  charges: [
    line('OFR', 'Ocean freight', { unit: 'CONTAINER', containerType: '40HC', rate: '1450', vatPercent: '0', amount: '1450.00', localAmount: '1957.50' }),
    line('DOC', 'Documents', { rate: '45', vatPercent: '10', amount: '45.00', localAmount: '60.75' }),
  ],
  agentCharges: [line('HDL', 'Handling', { party: 'Harbour Agents', side: 'DEBIT', term: 'COLLECT', rate: '50', amount: '50.00', localAmount: '67.50' })],
  costs: [line('OFR', 'Ocean freight', { party: 'Blue Line', unit: 'CONTAINER', containerType: '40HC', rate: '1200', amount: '1200.00', localAmount: '1620.00' })],
  receivable: '2018.25', tax: '6.08', agentBalance: '67.50', payable: '1620.00', profit: '465.75', currency: 'CAD', choices: CHOICES, version: 0, ...more,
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
  'GET /demo-bls/charges': ok(CHARGES),
  'GET /demo-bls': ok([bl(2, 'Eastgate Trading'), bl(1, 'Delta Freight')], { page: 0, size: 50, total: 2 }),
  'GET /demo-bls/1': ok(bl(1, 'Delta Freight')),
};
