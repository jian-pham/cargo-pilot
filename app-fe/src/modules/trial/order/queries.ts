import type { Fetcher } from '@/common/api/types';
import type { LogicOption } from '@/common/logic/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Order } from './types';

export const orderListQuery = (get: Fetcher, { q, page, size }: ListSearch) => ({
  queryKey: ['demo-orders', 'list', q, page, size],
  queryFn: () => get<Order[]>('/demo-orders', { q, page, size }),
});

export const demoOptionsQuery = (get: Fetcher) => ({ queryKey: ['demo-orders', 'options'], queryFn: () => get<LogicOption[]>('/demo-orders/options') });
