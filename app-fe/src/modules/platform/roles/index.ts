import { parseListSearch } from '@/common/navigation/address';
import type { Page } from '@/common/navigation/page';
import { roleListQuery, roleQuery } from './queries';
import { RoleForm } from './screens/RoleForm';
import { RoleList } from './screens/RoleList';

export const roles: Page = { component: RoleList, queries: (get, _, search) => [roleListQuery(get, parseListSearch(search))] };
/** One role, in a tab of its own (ADR 0026). */
export const role: Page = { component: RoleForm, queries: (get, id) => (id === 'new' ? [] : [roleQuery(get, id)]) };
