import type { Fetcher } from '@/common/api/types';

/** The choice that counts for this company, by the name of the option. `program` leaves only the options that reach it. */
export const choicesQuery = (get: Fetcher, program?: string) => (
  { queryKey: ['options', 'choices', ...(program ? [program] : [])], queryFn: () => get<Record<string, string>>('/options/choices', program ? { program } : undefined) });
