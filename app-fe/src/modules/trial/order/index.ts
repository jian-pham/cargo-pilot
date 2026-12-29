import { choicesQuery } from '@/common/logic/queries';
import { parseListSearch } from '@/common/navigation/address';
import type { Page } from '@/common/navigation/page';
import { demoOptionsQuery, orderListQuery } from './queries';
import { DemoFormScreen, DemoLinesScreen } from './screens/DemoForms';
import { DemoGridScreen } from './screens/DemoGrid';

/** To try options that change forms, tables and saves (ADR 0038). They are no design of an order. */
export const demoForm: Page = { component: DemoFormScreen, queries: (get) => [choicesQuery(get), demoOptionsQuery(get)] };
export const demoLines: Page = { ...demoForm, component: DemoLinesScreen };
export const demoGrid: Page = {
  component: DemoGridScreen,
  queries: (get, _, search) => [choicesQuery(get), demoOptionsQuery(get), orderListQuery(get, parseListSearch(search))],
};
