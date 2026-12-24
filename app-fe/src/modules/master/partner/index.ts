import { parseListSearch } from '@/common/navigation/address';
import { opened, type Page } from '@/common/navigation/page';
import { settingsQuery } from '@/common/settings/queries';
import { PartnerList } from './PartnerList';
import { partnerListQuery, partnerQuery } from './queries';

export const partners: Page = {
  component: PartnerList,
  queries: (get, _, search) => [partnerListQuery(get, parseListSearch(search)), settingsQuery(get, 'MDM_CMP_PTN'), ...opened(search, (id) => partnerQuery(get, id))],
};
