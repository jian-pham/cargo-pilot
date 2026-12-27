import type { Backend, Call } from '../../.storybook/screens/backend';
import type { Activity, ActivityDetail, Change } from '@/modules/platform/history/types';
import type { AppContext } from '@/modules/platform/types';
import { BACKEND, CONTEXT, moment, ok } from './data';

export const AUDITOR: AppContext = {
  ...CONTEXT,
  programs: [...CONTEXT.programs, {
    code: 'ADM_LOG_ACT', page: 'modules/platform/history', name: 'Actions of users', area: { code: 'ADM', name: 'Administration' }, group: { code: 'LOG', name: 'History' },
    controls: [{ code: 'activity:read', name: 'See the actions of users' }],
  }],
};

const activity = (id: number, local: string, more: Partial<Activity>): Activity => ({
  id, at: moment(`2026-12-24T${local}+07:00`), loginId: 'anna', userName: 'Anna Berg', office: 'SGN', screen: 'MDM_CMP_PTN', apiMethod: 'PUT',
  apiPath: '/api/partners/{id}', traceId: `4bf92f3577b34da6a3ce929d0e0e473${id}`, module: 'master', entity: 'TradePartner', recordId: 2, recordCode: 'DELTA',
  action: 'SAVE', status: 200, errorCode: null, durationMs: 48, clientIp: null, ...more,
});
const signIn: Partial<Activity> = {
  screen: null, apiMethod: 'POST', apiPath: '/api/auth/login', module: 'platform', entity: null, recordId: null, recordCode: null, action: 'SIGN_IN', clientIp: '203.0.113.7',
};
export const ACTIVITIES = [
  activity(5, '09:14:31', { loginId: 'olivia', userName: 'Olivia Operation', office: 'YYZ', status: 409, errorCode: 'staleVersion', durationMs: 21 }),
  activity(4, '09:12:05', {}),
  // Made without our screens: it has its API and no screen.
  activity(3, '09:03:40', { screen: null, apiMethod: 'POST', apiPath: '/api/partners', recordId: 5, recordCode: 'NORDIC', status: 201 }),
  // Nobody signed in, so there is no name and no office.
  activity(2, '08:59:12', { ...signIn, loginId: 'ana', userName: null, office: null, status: 401, errorCode: 'badCredentials', durationMs: 212 }),
  activity(1, '08:58:50', { ...signIn, durationMs: 205 }),
];

const { loginId, userName, office, screen, apiMethod, apiPath, traceId, at } = ACTIVITIES[1]!;
const CHANGE: Change = {
  id: 1, at, loginId, userName, office, screen, apiMethod, apiPath, traceId, module: 'master', entity: 'TradePartner', recordId: 2, recordCode: 'DELTA', action: 'UPDATE',
  changes: [{ field: 'name', before: 'Delta Freight', after: 'Delta Freight Forwarding JSC' }, { field: 'active', before: false, after: true }],
};
const detail = (id: number, changes: Change[] = []) => ok({ activity: ACTIVITIES.find((one) => one.id === id)!, changes } satisfies ActivityDetail);

const list = ({ query }: Call) => {
  const found = ACTIVITIES.filter((one) => (!query.loginId || one.loginId === query.loginId) && (!query.action || one.action === query.action)
    && (!query.result || (query.result === 'done') === !one.errorCode));
  return ok(found, { page: 0, size: 50, total: found.length });
};

/** What a user sees who may read the actions of the others. */
export const AUDIT: Backend = {
  ...BACKEND,
  'GET /context': ok(AUDITOR),
  'GET /activities': list,
  'GET /activities/2': detail(2),
  'GET /activities/4': detail(4, [CHANGE]),
  'GET /activities/5': detail(5),
};
