import type { Fetcher } from '@/common/types';
import type { AppContext } from './types';

export const contextQuery = (get: Fetcher) => ({ queryKey: ['context'], queryFn: () => get<AppContext>('/context') });
