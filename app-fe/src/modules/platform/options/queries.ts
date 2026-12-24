import type { Fetcher } from '@/common/api/types';
import type { OptionSubject } from './types';

export const optionsQuery = (get: Fetcher) => ({ queryKey: ['options'], queryFn: () => get<OptionSubject[]>('/options') });
