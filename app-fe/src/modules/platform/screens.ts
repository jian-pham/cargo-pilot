import { parseListSearch } from '@/common/navigation/address';
import { opened, type Screen } from '@/common/navigation/screen';
import { Profile } from './account/components/Profile';
import { ActivityList } from './history/ActivityList';
import { activityListQuery, activityQuery, parseActivitySearch } from './history/queries';
import { HomeScreen } from './HomeScreen';
import { MenuScreen } from './menu/MenuScreen';
import { ProgramList } from './menu/ProgramList';
import { boughtQuery } from './menu/queries';
import { OfficeList } from './offices/OfficeList';
import { officeListQuery, officeQuery } from './offices/queries';
import { OptionsScreen } from './options/OptionsScreen';
import { backupListQuery, backupQuery, optionsQuery } from './options/queries';
import { roleListQuery, roleQuery } from './roles/queries';
import { RoleForm } from './roles/RoleForm';
import { RoleList } from './roles/RoleList';
import { userLimitQuery, userListQuery, userQuery } from './users/queries';
import { UserList } from './users/UserList';

export const platformScreens: Screen[] = [
  { program: null, component: HomeScreen },
  { program: 'PROFILE', open: true, title: 'profile', component: Profile },
  {
    program: 'ADM_LOG_ACT',
    queries: (get, _, search) => [activityListQuery(get, parseActivitySearch(search)), ...opened(search, (id) => activityQuery(get, id))],
    component: ActivityList,
  },
  { program: 'ADM_ORG_OFC', queries: (get, _, search) => [officeListQuery(get, parseListSearch(search)), ...opened(search, (id) => officeQuery(get, id))], component: OfficeList },
  { program: 'ADM_ORG_USR', queries: (get, _, search) => [userListQuery(get, parseListSearch(search)), userLimitQuery(get), ...opened(search, (id) => userQuery(get, id))], component: UserList },
  { program: 'ADM_ORG_ROL', queries: (get, _, search) => [roleListQuery(get, parseListSearch(search))], component: RoleList },
  { program: 'ADM_ORG_ROL', record: true, queries: (get, id) => (id === 'new' ? [] : [roleQuery(get, id)]), component: RoleForm },
  { program: 'ADM_MNU_MST', component: MenuScreen },
  { program: 'ADM_MNU_PGM', queries: (get) => [boughtQuery(get)], component: ProgramList },
  // Which screens and buttons a role has is set where the role is. This entry of the menu leads to the same list.
  { program: 'ADM_MNU_ROL', queries: (get, _, search) => [roleListQuery(get, parseListSearch(search))], component: RoleList },
  { program: 'ADM_SYS_OPT', queries: (get, _, search) => [optionsQuery(get), backupListQuery(get), ...opened(search, (id) => backupQuery(get, id))], component: OptionsScreen },
];
