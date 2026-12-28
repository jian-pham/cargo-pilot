import { opened, type Page } from '@/common/navigation/page';
import { settingsQuery } from '@/common/settings/queries';
import { NewPartner } from './components/PartnerForm';
import { PartnerList } from './screens/PartnerList';
import { parsePartnerSearch, partnerListQuery, partnerQuery } from './queries';

export const partners: Page = {
  component: PartnerList,
  names: 'partner',
  form: NewPartner,
  queries: (get, _, search) => [partnerListQuery(get, parsePartnerSearch(search)), settingsQuery(get, 'MDM_CMP_PTN'), ...opened(search, (id) => partnerQuery(get, id))],
};
