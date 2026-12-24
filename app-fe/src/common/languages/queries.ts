import type { Fetcher } from '@/common/api/types';
import type { SupportedLanguage } from './types';

/** They change only when the backend is started again. */
export const languagesQuery = (get: Fetcher) => ({ queryKey: ['languages'], queryFn: () => get<SupportedLanguage[]>('/languages'), staleTime: Infinity });
