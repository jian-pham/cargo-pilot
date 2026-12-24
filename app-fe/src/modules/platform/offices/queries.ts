import type { Fetcher } from '@/common/api/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Office } from './types';

export const officeListQuery = (get: Fetcher, { q, page }: ListSearch) => ({
  queryKey: ['offices', 'list', q, page],
  queryFn: () => get<Office[]>('/offices', { q, page }),
});

export const officeQuery = (get: Fetcher, id: string) => ({
  queryKey: ['offices', 'one', id],
  queryFn: () => get<Office>(`/offices/${id}`),
});
