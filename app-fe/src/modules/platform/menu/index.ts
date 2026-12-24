import type { Page } from '@/common/navigation/page';
import { MenuScreen } from './MenuScreen';
import { ProgramList } from './ProgramList';
import { boughtQuery } from './queries';

export const menu: Page = { component: MenuScreen };
export const programs: Page = { component: ProgramList, queries: (get) => [boughtQuery(get)] };
