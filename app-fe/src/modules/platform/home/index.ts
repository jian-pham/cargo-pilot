import type { Page } from '@/common/navigation/page';
import { HomeScreen } from './screens/HomeScreen';

/** For any signed-in user, and without a code. */
export const home: Page = { component: HomeScreen, open: true };
