import type { Fetcher } from '@/common/api/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Office } from './types';

export const officeListQuery = (get: Fetcher, { q, page, size }: ListSearch) => ({
  queryKey: ['offices', 'list', q, page, size],
  queryFn: () => get<Office[]>('/offices', { q, page, size }),
});

export const officeQuery = (get: Fetcher, id: string) => ({
  queryKey: ['offices', 'one', id],
  queryFn: () => get<Office>(`/offices/${id}`),
});
