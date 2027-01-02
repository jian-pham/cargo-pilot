import type { Fetcher } from '@/common/api/types';
import type { LogicOption } from '@/common/logic/types';
import type { ListSearch } from '@/common/navigation/address';
import type { Bl, BlCharge } from './types';

/** One bill is asked for by its gate, which also forgets this list after a save. */
export const blListQuery = (get: Fetcher, { q, page, size }: ListSearch) => ({ queryKey: ['demo-bls', 'list', q, page, size], queryFn: () => get<Bl[]>('/demo-bls', { q, page, size }) });
export const blOptionsQuery = (get: Fetcher) => ({ queryKey: ['demo-bls', 'options'], queryFn: () => get<LogicOption[]>('/demo-bls/options') });
/** To say how many there are. `at`: the try after which it is asked, so that it does not get an answer from before that one. */
export const blCountQuery = (get: Fetcher, at: number) => ({ queryKey: ['demo-bls', 'count', at], queryFn: () => get<Bl[]>('/demo-bls', { page: 0, size: 1 }) });
/** What can be charged, with the names in the language of the user. Another language loads the page anew. */
export const blChargesQuery = (get: Fetcher) => ({ queryKey: ['demo-bls', 'charges'], queryFn: () => get<BlCharge[]>('/demo-bls/charges') });
