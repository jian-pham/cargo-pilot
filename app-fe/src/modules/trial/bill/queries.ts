import type { Fetcher } from '@/common/api/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Bill } from './types';

export const billListQuery = (get: Fetcher, { q, page, size }: ListSearch) => ({
  queryKey: ['trial-bills', 'list', q, page, size],
  queryFn: () => get<Bill[]>('/trial-bills', { q, page, size }),
});

export const billQuery = (get: Fetcher, id: string) => ({
  queryKey: ['trial-bills', 'one', id],
  queryFn: () => get<Bill>(`/trial-bills/${id}`),
});
