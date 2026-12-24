import { parseListSearch } from '@/common/navigation/address';
import { opened, type Page } from '@/common/navigation/page';
import { userLimitQuery, userListQuery, userQuery } from './queries';
import { UserList } from './UserList';

export const users: Page = {
  component: UserList,
  queries: (get, _, search) => [userListQuery(get, parseListSearch(search)), userLimitQuery(get), ...opened(search, (id) => userQuery(get, id))],
};
