import type { Fetcher } from '@/common/api/types';
import { parseFilters } from '@/common/navigation/address';
import { KINDS, type Location } from './types';

export type LocationSearch = ReturnType<typeof parseFilters<'q' | 'kind' | 'active'>>;

/** What cannot be a filter is ignored, as in every list. */
export function parseLocationSearch(search: string): LocationSearch {
  const found = parseFilters(search, ['q', 'kind', 'active']);
  return { ...found, kind: KINDS.find((kind) => kind === found.kind) ?? '', active: ['true', 'false'].includes(found.active) ? found.active : '' };
}

export const locationListQuery = (get: Fetcher, { page, ...filters }: LocationSearch) => ({
  queryKey: ['locations', 'list', filters, page],
  queryFn: () => get<Location[]>('/locations', { ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)), page }),
});

export const locationQuery = (get: Fetcher, id: string) => ({
  queryKey: ['locations', 'one', id],
  queryFn: () => get<Location>(`/locations/${id}`),
});
