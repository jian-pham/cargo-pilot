import type { Screen } from '@/common/navigation/screen';
import { PartnerForm } from './partner/PartnerForm';
import { PartnerList } from './partner/PartnerList';
import { partnerListQuery, partnerQuery } from './partner/queries';

export const masterScreens: Screen[] = [
  {
    path: /^\/partners$/,
    program: 'PARTNER',
    write: 'partner:write',
    queries: (get) => [partnerListQuery(get)],
    component: PartnerList,
  },
  {
    path: /^\/partners\/(new|[1-9]\d{0,17})$/,
    program: 'PARTNER',
    write: 'partner:write',
    queries: (get, id) => (id === 'new' ? [] : [partnerQuery(get, id)]),
    component: PartnerForm,
  },
];
