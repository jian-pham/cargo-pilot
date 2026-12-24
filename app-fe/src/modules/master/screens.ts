import { parseListSearch } from '@/common/navigation/address';
import { opened, type Screen } from '@/common/navigation/screen';
import { settingsQuery } from '@/common/settings/queries';
import { PartnerList } from './partner/PartnerList';
import { partnerListQuery, partnerQuery } from './partner/queries';

export const masterScreens: Screen[] = [
  {
    program: 'MDM_CMP_PTN',
    queries: (get, _, search) => [partnerListQuery(get, parseListSearch(search)), settingsQuery(get, 'MDM_CMP_PTN'), ...opened(search, (id) => partnerQuery(get, id))],
    component: PartnerList,
  },
];
