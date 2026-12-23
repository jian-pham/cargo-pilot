import type { Fetcher } from '@/common/api/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Partner } from './types';

export const partnerListQuery = (get: Fetcher, { q, page }: ListSearch) => ({
  queryKey: ['partners', 'list', q, page],
  queryFn: () => get<Partner[]>('/partners', { q, page }),
});

export const partnerQuery = (get: Fetcher, id: string) => ({
  queryKey: ['partners', 'one', id],
  queryFn: () => get<Partner>(`/partners/${id}`),
});
