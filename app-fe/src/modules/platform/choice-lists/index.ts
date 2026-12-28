import type { Page } from '@/common/navigation/page';
import { ChoiceListsScreen } from './screens/ChoiceListsScreen';
import { choiceListsQuery } from './queries';

export const choiceLists: Page = { component: ChoiceListsScreen, queries: (get) => [choiceListsQuery(get)] };
