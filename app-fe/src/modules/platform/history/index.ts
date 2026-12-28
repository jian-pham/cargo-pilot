import { opened, type Page } from '@/common/navigation/page';
import { ActivityList } from './screens/ActivityList';
import { activityListQuery, activityQuery, parseActivitySearch } from './queries';

export const activities: Page = {
  component: ActivityList,
  queries: (get, _, search) => [activityListQuery(get, parseActivitySearch(search)), ...opened(search, (id) => activityQuery(get, id))],
};
