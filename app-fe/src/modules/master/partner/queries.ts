import type { Fetcher } from '@/common/api/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Partner } from './types';

export const partnerListQuery = (get: Fetcher, { q, page, size }: ListSearch) => ({
  queryKey: ['partners', 'list', q, page, size],
  queryFn: () => get<Partner[]>('/partners', { q, page, size }),
});

export const partnerQuery = (get: Fetcher, id: string) => ({
  queryKey: ['partners', 'one', id],
  queryFn: () => get<Partner>(`/partners/${id}`),
});
