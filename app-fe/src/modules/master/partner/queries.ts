import type { Fetcher } from '@/common/api/types';
import type { Partner } from './types';

export const partnerListQuery = (get: Fetcher, q = '', page = 0) => ({
  queryKey: ['partners', 'list', q, page],
  queryFn: () => get<Partner[]>(`/partners?${new URLSearchParams({ q, page: String(page) })}`),
});

export const partnerQuery = (get: Fetcher, id: string) => ({
  queryKey: ['partners', 'one', id],
  queryFn: () => get<Partner>(`/partners/${id}`),
});
