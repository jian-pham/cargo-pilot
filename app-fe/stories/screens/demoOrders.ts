import type { Backend } from '../../.storybook/screens/backend';
import type { ScreenButton } from '@/common/buttons/types';
import type { LogicOption } from '@/common/logic/types';
import type { AppContext } from '@/modules/platform/types';
import type { Order } from '@/modules/trial/order/types';
import { BACKEND as SHARED, CONTEXT, ok } from './data';

const option = (name: string, label: string, initial: string, choices: Record<string, string>): LogicOption =>
  ({ name, label, help: 'What this option changes, and where.', programs: [], min: null, max: null, initial, value: null, choices: Object.entries(choices).map(([value, text]) => ({ value, label: text })) });

const OPTIONS = [
  option('demo.tax', 'Tax law', 'IVA', { NONE: 'No tax', VAT: 'VAT, added to the price', IVA: 'IVA, added, and 4% kept back' }),
  option('demo.currency', 'Currencies', 'OWN', { OWN: 'Only that of the company', ANY: 'Any, with a rate' }),
  option('demo.place', 'Where an order goes', 'CITY', { CITY: 'By city', PORT: 'By port, required' }),
  option('demo.columns', 'Columns of the list', 'ALL', { ALL: 'All', SHORT: 'The most important ones' }),
];
const CHOICES = { 'demo.tax': 'IVA', 'demo.currency': 'OWN', 'demo.place': 'CITY', 'demo.number': 'TYPED', 'demo.columns': 'ALL', 'demo.summary': 'ON' };
const order = (id: number, customer: string, more: Partial<Order> = {}): Order => ({
  id, number: `DEMO-${id}`, customer, city: 'Monterrey', port: null, taxNumber: 'AAA010101AAA', currency: 'MXN', rate: '1', note: null, lines: [{ id, description: 'Ocean freight', amount: '1000.00', vatPercent: '16' }],
  net: '1000.00', tax: '160.00', withheld: '40.00', total: '1120.00', localTotal: '1120.00', localCurrency: 'MXN', tasks: 0, choices: CHOICES, version: 0, state: 'DRAFT', invoiceNumber: null, ...more,
});
const button = (id: string, name: string, more: Partial<ScreenButton>): ScreenButton =>
  ({ id, function: id, name, target: '', icon: '', style: 'NORMAL', place: 'PANEL', group: null, conditions: [], otherwise: 'HIDDEN', reason: '', ...more });
const BUTTONS = [
  button('cancel-order', 'Cancel order', { icon: 'cancel', style: 'DANGER', conditions: [{ field: 'state', comparison: 'IS_NOT', values: ['CANCELLED'] }] }),
  button('issue-order', 'Issue', { icon: 'send', conditions: [{ field: 'state', comparison: 'IS', values: ['CONFIRMED'] }], otherwise: 'GREY', reason: 'Only a confirmed order can be issued' }),
  button('confirm-order', 'Confirm', { icon: 'check', conditions: [{ field: 'state', comparison: 'IS', values: ['DRAFT'] }] }),
];
const PROGRAMS = { ACC_OPR_DFM: ['Option demo: form', 'demo-form'], ACC_OPR_DFG: ['Option demo: form and grid', 'demo-lines'], ACC_OPR_DGR: ['Option demo: grid', 'demo-grid'] } as const;
const context: AppContext = {
  ...CONTEXT, programs: [...CONTEXT.programs, ...Object.entries(PROGRAMS).map(([code, [name, right]]) => ({
    code, name, area: { code: 'ACC', name: 'Accounting' }, group: { code: 'OPR', name: 'Operation' }, controls: [{ code: `${right}:read`, name: 'Open' }, { code: `${right}:write`, name: 'Save' }],
    ...(right !== 'demo-grid' && { buttons: BUTTONS }),
  }))],
};
export const chosen = (choices: Record<string, string>) => ok({ ...CHOICES, ...choices });

export const BACKEND: Backend = {
  ...SHARED,
  'GET /context': ok(context),
  'GET /options/choices': ok(CHOICES),
  'GET /demo-orders/options': ok(OPTIONS),
  'GET /demo-orders': ok([order(4, 'Eastgate Trading', { state: 'CANCELLED' }), order(3, 'Nordic Timber', { state: 'ISSUED', invoiceNumber: 'INV-00001' }), order(2, 'Delta Freight', { state: 'CONFIRMED' }), order(1, 'Blue Wave', { city: null, port: 'Veracruz', choices: { ...CHOICES, 'demo.place': 'PORT' } })], { page: 0, size: 50, total: 4 }),
  'POST /demo-orders': ({ body }) => ok({ ...order(3, 'Delta Freight'), ...body, id: 3 }),
  'POST /demo-orders/3/confirm?version=0': ok(order(3, 'Delta Freight', { state: 'CONFIRMED', version: 1 })),
  'POST /demo-orders/3/issue?version=1': ok(order(3, 'Delta Freight', { state: 'ISSUED', invoiceNumber: 'INV-00001', version: 2 })),
  'POST /demo-orders/3/cancel?version=2': ok(order(3, 'Delta Freight', { state: 'CANCELLED', invoiceNumber: 'INV-00001', version: 3 })),
};
