import type { Backend, Call } from '../../.storybook/screens/backend';
import type { Partner } from '@/modules/master/partner/types';
import type { AppContext } from '@/modules/platform/types';

const partner = (id: number, code: string, name: string, more: Partial<Partner> = {}): Partner =>
  ({ id, code, name, taxId: `03${String(id).padStart(8, '0')}`, address: null, email: `${code.toLowerCase()}@example.com`, active: true, version: 1, ...more });

export const PARTNERS = [
  partner(1, 'BLUEWAVE', 'Blue Wave Shipping Co., Ltd'),
  partner(2, 'DELTA', 'Delta Freight Forwarding JSC', { address: '12 Harbour Street, District 4' }),
  partner(3, 'EASTGATE', 'Eastgate Trading', { active: false, taxId: null }),
  partner(4, 'LONGNAME', 'Pacific and Atlantic International Logistics, Warehousing and Customs Services Company Limited'),
  partner(5, 'NORDIC', 'Nordic Timber AS', { email: null }),
];
const FIRST = PARTNERS[1]!;

export const CONTEXT: AppContext = {
  tenant: 'DEMO', tenantName: 'Demo Freight', loginId: 'anna', displayName: 'Anna Berg', office: { code: 'SGN', name: 'Ho Chi Minh City', timeZone: 'Asia/Ho_Chi_Minh' },
  programs: [{ code: 'MDM_CMP_PTN', name: 'Partners', area: { code: 'MDM', name: 'Master data' }, group: { code: 'CMP', name: 'Parties' },
    controls: [{ code: 'partner:read', name: 'Open' }, { code: 'partner:write', name: 'Save' }] }],
};
export const READER: AppContext = { ...CONTEXT, programs: CONTEXT.programs.map((program) => ({ ...program, controls: program.controls.slice(0, 1) })) };

export const ok = (data: unknown, meta: unknown = null) => ({ body: { data, meta } });
export const refusal = (status: number, code: string, message: string, fields: { name: string; code: string; message: string }[] = []) =>
  ({ status, body: { status, code, message, detail: message, fields } });

const moment = (local: string) => ({ epoch: Date.parse(local), local, zone: 'Asia/Ho_Chi_Minh', offset: '+07:00' });
/** Two lines of the history of a record. */
export const historyOf = (entity: string, path: string) => ok([
  { id: 2, at: moment('2026-12-24T09:12:00+07:00'), loginId: 'anna', userName: 'Anna Berg', screen: null, apiMethod: 'PUT', apiPath: `/api/${path}/{id}`, entity, action: 'UPDATE', changes: [{ field: 'name', before: 'Old name', after: 'New name' }] },
  { id: 1, at: moment('2026-12-22T10:05:00+07:00'), loginId: 'olivia', userName: 'Olivia Operation', screen: null, apiMethod: 'POST', apiPath: `/api/${path}`, entity, action: 'CREATE', changes: [] },
], { page: 0, size: 20, total: 2 });

const list = ({ query }: Call) => {
  const q = String(query.q ?? '').toLowerCase();
  const found = PARTNERS.filter((p) => `${p.code} ${p.name}`.toLowerCase().includes(q));
  return ok(found, { page: Number(query.page ?? 0), size: 50, total: found.length });
};

/** A backend where everything works. A story replaces the answers it is about. */
export const BACKEND: Backend = {
  'GET /context': ok(CONTEXT),
  'GET /partners': list,
  [`GET /partners/${FIRST.id}`]: ok(FIRST),
  [`PUT /partners/${FIRST.id}`]: ({ body }) => ok({ ...FIRST, ...body, version: FIRST.version + 1 }),
  'GET /partners/2/history': historyOf('TradePartner', 'partners'),
  'POST /partners': ({ body }) => ok({ ...body, id: 6, version: 0 }),
  // Signing in for real would leave the story.
  'POST /auth/login': refusal(401, 'badCredentials', 'Refused'),
  'POST /auth/logout': 'never',
};
