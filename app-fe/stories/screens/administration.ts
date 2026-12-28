import type { ScreenButton } from '@/common/buttons/types';
import type { Backend } from '../../.storybook/screens/backend';
import type { MenuNode } from '@/common/menu/types';
import type { Office } from '@/modules/platform/offices/types';
import type { ChoiceList, ListChoice } from '@/modules/platform/choice-lists/types';
import type { Backup, BackupDetail, Compared, OptionSubject } from '@/modules/platform/options/types';
import type { RoleControls } from '@/modules/platform/roles/types';
import type { AppContext } from '@/modules/platform/types';
import type { User } from '@/modules/platform/users/types';
import { BACKEND, CONTEXT, historyOf, ok, refusal } from './data';
import { LOGIC } from './trialBills';

const ADM = { area: { code: 'ADM', name: 'Administration' }, group: { code: 'ORG', name: 'Organisation' } };
const screenOf = (code: string, name: string, right: string) =>
  ({ code, name, ...ADM, controls: [{ code: `${right}:read`, name: `See ${name.toLowerCase()}` }, { code: `${right}:write`, name: `Add and change ${name.toLowerCase()}` }] });
const PASSWORD_LINK: ScreenButton = {
  id: 'password-link', function: 'password-link', target: '', name: 'New password link', icon: 'key', style: 'NORMAL', place: 'PANEL', group: null,
  conditions: [{ field: 'active', comparison: 'IS', values: ['true'] }], otherwise: 'HIDDEN', reason: '',
};
const SYS = { code: 'SYS', name: 'System' };
const MNU = { code: 'MNU', name: 'Menu' };
export const ADMINISTRATOR: AppContext = {
  ...CONTEXT, programs: [...CONTEXT.programs, screenOf('ADM_ORG_OFC', 'Offices', 'office'), { ...screenOf('ADM_ORG_USR', 'Users', 'user'), buttons: [PASSWORD_LINK] }, screenOf('ADM_ORG_ROL', 'Roles', 'role'),
    { ...screenOf('ADM_SYS_MCD', 'Choice lists', 'choice-list'), group: SYS }, { ...screenOf('ADM_SYS_OPT', 'Options', 'option'), group: SYS },
    { ...screenOf('ADM_MNU_MST', 'Master menu', 'menu'), group: MNU }, { code: 'ADM_MNU_PGM', name: 'Programs', ...ADM, group: MNU, controls: [] },
    { code: 'ADM_MNU_ROL', name: 'Rights of roles', ...ADM, group: MNU, controls: [] }],
};

const office = (id: number, code: string, name: string, timeZone: string, activeUsers: number, active = true): Office => ({ id, code, name, timeZone, activeUsers, active, version: 1 });
const OFFICES = [office(1, 'SGN', 'Ho Chi Minh City', 'Asia/Ho_Chi_Minh', 9), office(2, 'YYZ', 'Toronto', 'America/Toronto', 3), office(3, 'YVR', 'Vancouver', 'America/Vancouver', 0, false)];

const role = (id: number, code: string, name: string, system = false) => ({ id, code, name, system, version: 1 });
const ROLES = [role(1, 'ACCOUNTANT', 'Accounting'), role(2, 'ADMIN', 'Administrator', true), role(3, 'OPERATOR', 'Operation')];
const tableOf = (index: number, given: string[]): RoleControls => ({
  role: ROLES[index]!,
  controls: ADMINISTRATOR.programs.flatMap((program) => program.controls.map((control) =>
    ({ ...control, programCode: program.code, programName: program.name, given: ROLES[index]!.system || given.includes(control.code) }))),
});

export const OPERATOR_RIGHTS = tableOf(2, ['partner:read', 'partner:write']);

const user = (id: number, loginId: string, displayName: string, at: Office, roles: number[], more: Partial<User> = {}): User =>
  ({ id, loginId, displayName, email: `${loginId}@example.com`, office: at, roles: roles.map((index) => ROLES[index]!), language: 'en', active: true, version: 1, ...more });
const USERS = [user(1, 'anna', 'Anna Berg', OFFICES[0]!, [1]), user(2, 'olivia', 'Olivia Operation', OFFICES[1]!, [0, 2]), user(3, 'paul', 'Paul Left', OFFICES[1]!, [2], { active: false })];

export const LINK = {
  link: 'http://localhost:3000/password#demo.Zm9yLXRoZS1zdG9yeS1vbmx5', expiresAt: { epoch: 1798192800000, local: '2026-12-25T17:00:00+07:00', zone: 'Asia/Ho_Chi_Minh', offset: '+07:00' },
};
const fieldOption = (field: string, label: string, value: string | null): OptionSubject['options'][number] =>
  ({ name: `field.${field}.use`, label, help: 'Whether the form asks for it.', type: 'choice', choices: ['optional', 'required', 'hidden'], initial: 'optional', value, screens: [] });
export const OPTIONS: OptionSubject[] = [{
  place: 'block:list', label: 'Lists', options: [{
    name: 'page-size', label: 'Rows on a page', help: 'How many records a list shows before you go to its next page. More rows take longer to load.',
    type: 'choice', choices: [20, 50, 100, 200], initial: 50, value: 20,
    screens: [{ code: 'ADM_ORG_OFC', name: 'Offices', value: null }, { code: 'ADM_ORG_USR', name: 'Users', value: null }, { code: 'MDM_CMP_PTN', name: 'Partners', value: 100 }],
  }],
}, {
  place: 'MDM_CMP_PTN', label: 'Partners', options: [fieldOption('partnerGroup', 'Partner group', null), fieldOption('taxId', 'Tax ID', 'required'), fieldOption('address', 'Address', null), fieldOption('email', 'Email', 'hidden')],
}, {
  place: 'MDM_LOC_LCN', label: 'Locations', options: [
    { name: 'field.country.initial', label: 'Country, offered first', help: 'A new record starts with it.', type: 'country', choices: null, initial: '', value: 'VN', screens: [] },
    { name: 'field.timeZone.initial', label: 'Time zone, offered first', help: 'A new record starts with it.', type: 'time-zone', choices: null, initial: '', value: null, screens: [] },
  ],
}];
const madeAt = (local: string) => ({ epoch: Date.parse(local), local, zone: 'Asia/Ho_Chi_Minh', offset: '+07:00' });
const BACKUPS: Backup[] = [
  { id: 2, kind: 'WEEK', period: '2026-12-14', createdAt: madeAt('2026-12-21T00:12:00+07:00'), version: 9 },
  { id: 1, kind: 'MONTH', period: '2026-11-01', createdAt: madeAt('2026-12-01T00:12:00+07:00'), version: 7 },
];
export const COMPARED: Compared = {
  version: 12, leftOut: [],
  differences: [
    { place: 'MDM_CMP_PTN', placeLabel: 'Partners', name: 'page-size', label: 'Rows on a page', type: 'choice', now: 100, then: null },
    { place: 'block:list', placeLabel: 'Lists', name: 'page-size', label: 'Rows on a page', type: 'choice', now: 20, then: 50 },
  ],
};
export const BACKUP: BackupDetail = { backup: BACKUPS[0]!, file: { tenant: 'demo', version: 9 }, compared: COMPARED };
const node = (kind: MenuNode['kind'], code: string, parentCode: string | null, name: string, vi: string, sortOrder: number, more: Partial<MenuNode> = {}): MenuNode =>
  ({ kind, code, parentCode, name, names: { vi }, icon: null, sortOrder, hidden: false, own: false, changed: [], fixed: false, version: null, ...more });
/** The standard, with what this company changed: a name, a hidden program and a group of its own. */
export const MENU: MenuNode[] = [
  node('AREA', 'MDM', null, 'Master data', 'Dữ liệu gốc', 10),
  node('GROUP', 'MDM_CMP', 'MDM', 'Companies', 'Đối tác', 10, { changed: ['name'], version: 1 }),
  node('PROGRAM', 'MDM_CMP_PTN', 'MDM_CMP', 'Partners', 'Đối tác', 10),
  node('GROUP', 'X_LOCAL', 'MDM', 'Local lists', 'Danh mục riêng', 20, { own: true, version: 0 }),
  node('AREA', 'ADM', null, 'Administration', 'Quản trị', 20, { fixed: true }),
  node('GROUP', 'ADM_ORG', 'ADM', 'Organisation', 'Tổ chức', 10, { fixed: true }),
  node('PROGRAM', 'ADM_ORG_USR', 'ADM_ORG', 'Users', 'Người dùng', 10, { fixed: true }),
  node('PROGRAM', 'ADM_ORG_OFC', 'ADM_ORG', 'Offices', 'Văn phòng', 20, { hidden: true, changed: ['hidden'], version: 2 }),
];
export const CHOICE_LISTS: ChoiceList[] = [
  { code: 'freight-terms', name: 'Freight terms', kind: 'FIXED', screens: ['Shipments', 'Invoices'] }, { code: 'partner-group', name: 'Partner group', kind: 'OPEN', screens: ['Partners'] },
];
const choice = (id: number, code: string, name: string, vi: string, sortOrder: number, more: Partial<ListChoice> = {}): ListChoice =>
  ({ id, code, name, names: vi ? { vi } : {}, sortOrder, active: true, product: true, remark: null, version: 0, ...more });
export const GROUPS = [
  choice(3, 'AGENT', 'Overseas agent', 'Đại lý nước ngoài', 10), choice(4, 'OLD', 'Old group', '', 20, { active: false }),
  choice(5, 'VIP', 'Key customer', 'Khách hàng lớn', 60, { product: false, remark: 'Agreed with sales' }),
];
const page = (rows: unknown[]) => ok(rows, { page: 0, size: 50, total: rows.length });

/** What an administrator of a company sees. */
export const ADMINISTRATION: Backend = {
  ...BACKEND,
  'GET /context': ok(ADMINISTRATOR),
  'GET /offices': page(OFFICES),
  'GET /offices/2': ok(OFFICES[1]),
  'GET /offices/2/history': historyOf('Office', 'offices'),
  'POST /offices': ({ body }) => ok({ ...office(4, '', '', '', 0), ...body }),
  'GET /user-limit': ok({ active: 12, most: 50 }),
  'GET /users': ({ query }) => page(USERS.filter((one) => !query.office || one.office.code === query.office)),
  'GET /users/2': ok(USERS[1]),
  'GET /users/3': ok(USERS[2]),
  'GET /users/2/history': historyOf('AppUser', 'users'),
  'POST /users/2/password-link': ok(LINK),
  'GET /choice-lists': ok(CHOICE_LISTS),
  'GET /choice-lists/freight-terms/choices': ok([choice(1, 'PREPAID', 'Prepaid', 'Trả trước', 10), choice(2, 'COLLECT', 'Collect', 'Trả sau', 20)]),
  'GET /choice-lists/partner-group/choices': ok(GROUPS),
  'POST /choice-lists/partner-group/changes': ok(GROUPS),
  'GET /options': ok(OPTIONS),
  'GET /options/logic': ok(LOGIC),
  'GET /options/backups': ok(BACKUPS),
  'GET /options/backups/2': ok(BACKUP),
  'POST /options/backups/2/restore': ok(null),
  'POST /options/file/differences': ok(COMPARED),
  'PUT /options/block%3Alist/page-size': ok(null),
  'DELETE /options/MDM_CMP_PTN/page-size': ok(null),
  'PUT /options/MDM_LOC_LCN/field.country.initial': refusal(403, 'subscriptionReadOnly', 'The subscription has ended. You can read, but not change anything.'),
  'GET /menu': ok(MENU),
  'GET /programs': ok(ADMINISTRATOR.programs),
  'GET /roles': page(ROLES),
  'GET /roles/1/controls': ok(tableOf(0, ['partner:read'])),
  'GET /roles/2/controls': ok(tableOf(1, [])),
  'GET /roles/3/controls': ok(OPERATOR_RIGHTS),
};
