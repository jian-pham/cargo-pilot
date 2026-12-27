import type { Backend, Call } from '../../.storybook/screens/backend';
import type { Location } from '@/modules/master/location/types';
import type { AppContext } from '@/modules/platform/types';
import { BACKEND as SHARED, COLUMNS, CONTEXT, historyOf, ok } from './data';

const location = (id: number, code: string, name: string, kinds: Location['kinds'], timeZone: string, more: Partial<Location> = {}): Location =>
  ({ id, code, name, country: code.slice(0, 2), kinds, timeZone, active: true, version: 1, ...more });
export const LOCATIONS = [
  location(1, 'CNSHG', 'Shanghai', ['SEAPORT'], 'Asia/Shanghai'),
  location(2, 'VNHPH', 'Haiphong', ['SEAPORT', 'AIRPORT'], 'Asia/Ho_Chi_Minh'),
  location(3, 'USHOU', 'Houston', ['SEAPORT'], 'America/Chicago', { active: false }),
  location(4, 'X-DEPOT1', 'Depot of the company in Binh Duong', ['INLAND'], 'Asia/Ho_Chi_Minh', { country: 'VN' }),
];
const FIRST = LOCATIONS[1]!;

const context: AppContext = {
  ...CONTEXT, programs: [...CONTEXT.programs, { code: 'MDM_LOC_LCN', page: 'modules/master/location', name: 'Locations', area: { code: 'MDM', name: 'Master data' }, group: { code: 'LOC', name: 'Places' },
    controls: [{ code: 'location:read', name: 'Open' }, { code: 'location:write', name: 'Save' }] }],
};
export const READER = ok({ ...context, programs: context.programs.map((program) => ({ ...program, controls: program.controls.slice(0, 1) })) });

const list = ({ query }: Call) => {
  const q = String(query.q ?? '').toLowerCase();
  const found = LOCATIONS.filter((l) => `${l.code} ${l.name}`.toLowerCase().includes(q) && (!query.kind || l.kinds.some((kind) => kind === query.kind))
    && (!query.active || String(l.active) === String(query.active)));
  return ok(found, { page: 0, size: 50, total: found.length });
};

export const BACKEND: Backend = {
  ...SHARED,
  'GET /context': ok(context),
  'GET /locations': list,
  'GET /settings/MDM_LOC_LCN': ok({
    ...COLUMNS, place: 'MDM_LOC_LCN',
    columns: ['code', 'name', 'country', 'kinds', 'timeZone', 'status'].map((name) => ({ name, width: null, hidden: false, fixed: name === 'code' })),
  }),
  [`GET /locations/${FIRST.id}`]: ok(FIRST),
  [`PUT /locations/${FIRST.id}`]: ({ body }) => ok({ ...FIRST, ...body, version: FIRST.version + 1 }),
  [`GET /locations/${FIRST.id}/history`]: historyOf('Location', 'locations'),
  'POST /locations': ({ body }) => ok({ ...body, id: 5, version: 0 }),
};
