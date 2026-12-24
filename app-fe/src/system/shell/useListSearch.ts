'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type ListSearch, parseListSearch } from '@/common/navigation/address';

/**
 * What a list shows, kept in the address: `q`, `page` and the filters named here. A new search or filter starts at the first
 * page. An empty filter is left out. The record that is open stays open.
 */
export function useListSearch<F extends string = never>(...filters: F[]) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const search = {
    ...parseListSearch(params.toString()),
    ...Object.fromEntries(filters.map((name) => [name, params.get(name) ?? ''])),
  } as ListSearch & Record<F, string>;
  const change = (next: Partial<ListSearch & Record<F, string>>) => {
    const { page, ...rest } = { ...search, page: 0, ...next };
    const query = new URLSearchParams(Object.entries(rest as Record<string, string>).filter(([, value]) => value.trim()).map(([key, value]) => [key, value.trim()]));
    if (page > 0) query.set('page', String(page + 1));
    const open = params.get('open');
    if (open) query.set('open', open);
    router.push(query.size ? `${path}?${query}` : path);
  };
  return [search, change] as const;
}
