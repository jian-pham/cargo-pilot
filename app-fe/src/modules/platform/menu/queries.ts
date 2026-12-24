import type { Fetcher } from '@/common/api/types';
import type { Program } from '../types';

/** What the company bought, on for everybody. */
export const boughtQuery = (get: Fetcher) => ({ queryKey: ['programs'], queryFn: () => get<Program[]>('/programs') });
