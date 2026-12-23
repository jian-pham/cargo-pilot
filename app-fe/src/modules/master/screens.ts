import { parseListSearch } from '@/common/navigation/address';
import type { Screen } from '@/common/navigation/screen';
import { PartnerForm } from './partner/PartnerForm';
import { PartnerList } from './partner/PartnerList';
import { partnerListQuery, partnerQuery } from './partner/queries';

export const masterScreens: Screen[] = [
  {
    program: 'PARTNER',
    write: 'partner:write',
    queries: (get, _, search) => [partnerListQuery(get, parseListSearch(search))],
    component: PartnerList,
  },
  {
    program: 'PARTNER',
    record: true,
    write: 'partner:write',
    queries: (get, id) => (id === 'new' ? [] : [partnerQuery(get, id)]),
    component: PartnerForm,
  },
];
