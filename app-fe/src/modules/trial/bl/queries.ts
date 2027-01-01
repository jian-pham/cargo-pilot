import type { Fetcher } from '@/common/api/types';
import type { LogicOption } from '@/common/logic/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Bl } from './types';

export const blListQuery = (get: Fetcher, { q, page, size }: ListSearch) => ({ queryKey: ['demo-bls', 'list', q, page, size], queryFn: () => get<Bl[]>('/demo-bls', { q, page, size }) });
export const blQuery = (get: Fetcher, id: string) => ({ queryKey: ['demo-bls', 'one', id], queryFn: () => get<Bl>(`/demo-bls/${id}`) });
export const blOptionsQuery = (get: Fetcher) => ({ queryKey: ['demo-bls', 'options'], queryFn: () => get<LogicOption[]>('/demo-bls/options') });
