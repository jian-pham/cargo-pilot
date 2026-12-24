'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { createApi } from '@/common/api/http';
import type { MenuChange, MenuNode } from './types';

/** The client of a tenant or of system administration. Both have the same calls below their own path. */
export type MenuApi = Pick<ReturnType<typeof createApi>, 'get' | 'put' | 'delete'>;
const KEY = ['menu'];

export const useMenuNodes = (api: MenuApi) => useQuery({ queryKey: KEY, queryFn: () => api.get<MenuNode[]>('/menu'), staleTime: 0 });

const pathOf = ({ kind, code }: Pick<MenuNode, 'kind' | 'code'>) => `/menu/${kind}/${encodeURIComponent(code)}`;

/** `standard` puts one entry back, or deletes an own one; without an entry the whole menu. The menu at the side is asked for again. */
export function useMenuChanges(api: MenuApi) {
  const client = useQueryClient();
  // Also after a refusal: of several entries the first ones may be saved.
  const onSettled = () => Promise.all([KEY, ['context']].map((queryKey) => client.invalidateQueries({ queryKey })));
  const save = useMutation({
    mutationFn: async (changes: MenuChange[]) => { for (const { kind, code, ...change } of changes) await api.put<MenuNode>(pathOf({ kind, code }), change); },
    onSettled,
  });
  const standard = useMutation({ mutationFn: (node: MenuNode | null) => api.delete(node ? pathOf(node) : '/menu'), onSettled });
  return { save, standard };
}
