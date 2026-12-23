import type { Fetcher } from '@/common/api/types';
import type { AppContext } from './types';

export const contextQuery = (get: Fetcher) => ({ queryKey: ['context'], queryFn: () => get<AppContext>('/context') });
