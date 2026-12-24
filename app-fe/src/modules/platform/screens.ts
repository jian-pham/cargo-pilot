import { parseListSearch } from '@/common/navigation/address';
import type { Screen } from '@/common/navigation/screen';
import { Profile } from './account/components/Profile';
import { ActivityList } from './history/ActivityList';
import { activityListQuery, parseActivitySearch } from './history/queries';
import { HomeScreen } from './HomeScreen';
import { OfficeForm } from './offices/OfficeForm';
import { OfficeList } from './offices/OfficeList';
import { officeListQuery, officeQuery } from './offices/queries';
import { roleListQuery, roleQuery } from './roles/queries';
import { RoleForm } from './roles/RoleForm';
import { RoleList } from './roles/RoleList';
import { userLimitQuery, userListQuery, userQuery } from './users/queries';
import { UserForm } from './users/UserForm';
import { UserList } from './users/UserList';

export const platformScreens: Screen[] = [
  { program: null, component: HomeScreen },
  { program: 'PROFILE', open: true, title: 'profile', component: Profile },
  {
    program: 'ADM_LOG_ACT',
    queries: (get, _, search) => [activityListQuery(get, parseActivitySearch(search))],
    component: ActivityList,
  },
  { program: 'ADM_ORG_OFC', queries: (get, _, search) => [officeListQuery(get, parseListSearch(search))], component: OfficeList },
  { program: 'ADM_ORG_OFC', record: true, queries: (get, id) => (id === 'new' ? [] : [officeQuery(get, id)]), component: OfficeForm },
  { program: 'ADM_ORG_USR', queries: (get, _, search) => [userListQuery(get, parseListSearch(search)), userLimitQuery(get)], component: UserList },
  { program: 'ADM_ORG_USR', record: true, queries: (get, id) => (id === 'new' ? [] : [userQuery(get, id)]), component: UserForm },
  { program: 'ADM_ORG_ROL', queries: (get, _, search) => [roleListQuery(get, parseListSearch(search))], component: RoleList },
  { program: 'ADM_ORG_ROL', record: true, queries: (get, id) => (id === 'new' ? [] : [roleQuery(get, id)]), component: RoleForm },
];
