import { opened, type Page } from '@/common/navigation/page';
import { settingsQuery } from '@/common/settings/queries';
import { PartnerList } from './PartnerList';
import { parsePartnerSearch, partnerListQuery, partnerQuery } from './queries';

export const partners: Page = {
  component: PartnerList,
  queries: (get, _, search) => [partnerListQuery(get, parsePartnerSearch(search)), settingsQuery(get, 'MDM_CMP_PTN'), ...opened(search, (id) => partnerQuery(get, id))],
};
