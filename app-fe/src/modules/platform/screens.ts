import type { Screen } from '@/common/navigation/screen';
import { Profile } from './account/components/Profile';
import { HomeScreen } from './HomeScreen';

export const platformScreens: Screen[] = [
  { program: null, component: HomeScreen },
  { program: 'PROFILE', open: true, title: 'profile', component: Profile },
];
