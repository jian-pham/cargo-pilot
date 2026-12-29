import type { Fetcher } from '@/common/api/types';

/** The choice that counts for this company, by the name of the option. */
export const choicesQuery = (get: Fetcher) => ({ queryKey: ['options', 'choices'], queryFn: () => get<Record<string, string>>('/options/choices') });
