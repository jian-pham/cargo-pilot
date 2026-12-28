import type { Page } from '@/common/navigation/page';
import { MenuScreen } from './screens/MenuScreen';
import { ProgramList } from './screens/ProgramList';
import { boughtQuery } from './queries';

export const menu: Page = { component: MenuScreen };
export const programs: Page = { component: ProgramList, queries: (get) => [boughtQuery(get)] };
