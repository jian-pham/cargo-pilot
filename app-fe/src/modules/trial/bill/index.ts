import { parseListSearch } from '@/common/navigation/address';
import { opened, type Page } from '@/common/navigation/page';
import { BillList } from './screens/BillList';
import { billListQuery, billQuery } from './queries';

export const trialBills: Page = {
  component: BillList,
  queries: (get, _, search) => [billListQuery(get, parseListSearch(search)), ...opened(search, (id) => billQuery(get, id))],
};
