import type { Fetcher } from '@/common/api/types';
import { type ListSearch, parseFilters, parseListSearch } from '@/common/navigation/address';
import type { Partner } from './types';

export type PartnerSearch = ListSearch & { /** '' for all. */ partnerGroup: string };

/** The longest code of a choice. A longer value is no filter. */
const GROUP_LENGTH = 20;

export function parsePartnerSearch(search: string): PartnerSearch {
  const { partnerGroup } = parseFilters(search, ['partnerGroup']);
  return { ...parseListSearch(search), partnerGroup: partnerGroup.length > GROUP_LENGTH ? '' : partnerGroup };
}

export const partnerListQuery = (get: Fetcher, { q, partnerGroup, page, size }: PartnerSearch) => ({
  queryKey: ['partners', 'list', q, partnerGroup, page, size],
  queryFn: () => get<Partner[]>('/partners', { q, partnerGroup: partnerGroup || undefined, page, size }),
});

export const partnerQuery = (get: Fetcher, id: string) => ({
  queryKey: ['partners', 'one', id],
  queryFn: () => get<Partner>(`/partners/${id}`),
});
