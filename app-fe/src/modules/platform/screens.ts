import type { Screen } from '@/common/navigation/screen';
import { HomeScreen } from './HomeScreen';

export const platformScreens: Screen[] = [{ path: /^\/$/, program: null, component: HomeScreen }];
