import type { Backend } from '../../.storybook/screens/backend';
import type { LogicOption } from '@/common/logic/types';
import type { AppContext } from '@/modules/platform/types';
import type { Bill } from '@/modules/trial/bill/types';
import { BACKEND as SHARED, CONTEXT, historyOf, ok } from './data';

/** What the backend shows of the options of a company (ADR 0036). */
export const LOGIC: LogicOption[] = [
  { name: 'bill.vat', label: 'How VAT gets into a bill', help: 'Counts for new bills. A bill keeps the way it was made with.', programs: ['Trial bills'], min: null, max: null, initial: 'BY_HAND', value: 'PER_RATE',
    choices: [{ value: 'BY_HAND', label: 'Typed by hand' }, { value: 'ONE_LINE', label: 'Worked out, as one VAT line' }, { value: 'PER_RATE', label: 'Worked out, as one VAT line for each percentage' }] },
  { name: 'bill.credit-limit', label: 'Credit limit of each customer', help: 'In the currency of the company.', programs: ['Trial bills'], min: '0', max: '999999999999', initial: '0', value: null, choices: [] },
];

export const BILL: Bill = {
  id: 2, number: 'TRIAL-2', customerId: 2, customerCode: 'DELTA', customerName: 'Delta Freight Forwarding JSC', billDate: '2026-12-28', departureDate: null, currency: 'USD', rate: '1.35',
  rateDateFrom: 'BILL_DATE', rateDate: '2026-12-28', vatWay: 'PER_RATE', localCurrency: 'CAD', version: 1,
  lines: [{ description: 'Ocean freight', amount: '1200.00', vatPercent: '0' }, { description: 'Trucking', amount: '300.50', vatPercent: '10' }],
  vatLines: [{ percent: '0', base: '1200.00', amount: '0.00' }, { percent: '10', base: '300.50', amount: '30.05' }],
  net: '1500.50', vat: '30.05', total: '1530.55', localTotal: '2066.24',
};
const context: AppContext = {
  ...CONTEXT, programs: [...CONTEXT.programs, { code: 'ACC_OPR_TRL', name: 'Trial bills', area: { code: 'ACC', name: 'Accounting' }, group: { code: 'OPR', name: 'Operation' },
    controls: [{ code: 'trial-bill:read', name: 'Open' }, { code: 'trial-bill:write', name: 'Save' }] }],
};
export const READER = ok({ ...context, programs: context.programs.map((program) => ({ ...program, controls: program.controls.slice(0, 1) })) });

export const BACKEND: Backend = {
  ...SHARED,
  'GET /context': ok(context),
  'GET /trial-bills': ok([BILL], { page: 0, size: 50, total: 1 }),
  'GET /trial-bills/start': ok({ vatWay: 'PER_RATE', rateDateFrom: 'BILL_DATE', localCurrency: 'CAD' }),
  'GET /trial-bills/customers': ok([{ id: 2, code: 'DELTA', name: 'Delta Freight Forwarding JSC' }], { page: 0, size: 20, total: 1 }),
  'GET /trial-bills/2': ok(BILL),
  'GET /trial-bills/2/history': historyOf('Bill', 'trial-bills'),
  'POST /trial-bills': ({ body }) => ok({ ...BILL, ...body, id: 2 }),
  'PUT /trial-bills/2': ({ body }) => ok({ ...BILL, ...body, version: 2 }),
};
