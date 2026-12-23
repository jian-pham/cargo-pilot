import type { Screen } from '@/common/navigation/screen';
import { Profile } from './account/components/Profile';
import { ActivityList } from './history/ActivityList';
import { activityListQuery, parseActivitySearch } from './history/queries';
import { HomeScreen } from './HomeScreen';

export const platformScreens: Screen[] = [
  { program: null, component: HomeScreen },
  { program: 'PROFILE', open: true, title: 'profile', component: Profile },
  {
    program: 'ADM_LOG_ACT',
    queries: (get, _, search) => [activityListQuery(get, parseActivitySearch(search))],
    component: ActivityList,
  },
];
