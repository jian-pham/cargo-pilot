import { parseListSearch } from '@/common/navigation/address';
import { opened, type Page } from '@/common/navigation/page';
import { OfficeList } from './screens/OfficeList';
import { officeListQuery, officeQuery } from './queries';

export const offices: Page = {
  component: OfficeList,
  queries: (get, _, search) => [officeListQuery(get, parseListSearch(search)), ...opened(search, (id) => officeQuery(get, id))],
};
