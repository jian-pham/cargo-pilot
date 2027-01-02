import type { Fetcher } from '@/common/api/types';
import type { LogicOption } from '@/common/logic/types';
import type { Bl } from '../types';

export const blOptionsQuery = (get: Fetcher) => ({ queryKey: ['demo-bls', 'options'], queryFn: () => get<LogicOption[]>('/demo-bls/options') });
/** To say how many there are. `at`: the try after which it is asked, so that it does not get an answer from before that one. */
export const blCountQuery = (get: Fetcher, at: number) => ({ queryKey: ['demo-bls', 'count', at], queryFn: () => get<Bl[]>('/demo-bls', { page: 0, size: 1 }) });
