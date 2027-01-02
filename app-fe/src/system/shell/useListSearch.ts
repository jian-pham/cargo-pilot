'use client';
import { formatFilters, type ListSearch, parseListSearch } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { useTabPlace } from '@/common/navigation/tab-context';

/**
 * What the list of this tab shows, kept in the address: `q`, `page`, `size` and the filters named here. A new search or filter starts at the
 * first page. An empty filter is left out. The record that is open stays open.
 */
export function useListSearch<F extends string = never>(...filters: F[]) {
  const tab = useTabPlace();
  const nav = useNavigate();
  const params = new URLSearchParams(tab?.search);
  const search = {
    ...parseListSearch(params.toString()),
    ...Object.fromEntries(filters.map((name) => [name, params.get(name) ?? ''])),
  } as ListSearch & Record<F, string>;
  const change = (next: Partial<ListSearch & Record<F, string>>) => {
    const { page, size, ...rest } = { ...search, page: 0, ...next };
    const texts = Object.fromEntries(Object.entries(rest as Record<string, string>).map(([key, value]) => [key, value.trim()]));
    const query = new URLSearchParams(formatFilters({ ...texts, page, size }));
    const open = params.get('open');
    if (open) query.set('open', open);
    nav.push(`${tab?.path ?? ''}${query.size ? `?${query}` : ''}`);
  };
  return [search, change] as const;
}
