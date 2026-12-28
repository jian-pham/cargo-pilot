'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { createApi } from '@/common/api/http';
import { useTableSaveKey } from '@/common/api/saveKey';
import type { MenuChange, MenuNode } from './types';

/** The client of a tenant or of system administration. Both have the same calls below their own path. */
export type MenuApi = Pick<ReturnType<typeof createApi>, 'get' | 'create' | 'delete'>;
const KEY = ['menu'];

export const useMenuNodes = (api: MenuApi) => useQuery({ queryKey: KEY, queryFn: () => api.get<MenuNode[]>('/menu'), staleTime: 0 });

const pathOf = ({ kind, code }: Pick<MenuNode, 'kind' | 'code'>) => `/menu/${kind}/${encodeURIComponent(code)}`;

/** `save` takes everything or nothing. `standard` puts one entry back; without an entry the whole menu. The menu at the side is asked for again. */
export function useMenuChanges(api: MenuApi) {
  const client = useQueryClient();
  const key = useTableSaveKey();
  // Also after a refusal: somebody else may have been faster.
  const onSettled = () => Promise.all([KEY, ['context']].map((queryKey) => client.invalidateQueries({ queryKey })));
  const save = useMutation({
    mutationFn: (changes: { added?: MenuChange[]; changed: MenuChange[]; deleted?: MenuChange[] }) => api.create<MenuNode[]>('/menu/changes', { added: [], ...changes }, key),
    onSettled,
  });
  const standard = useMutation({ mutationFn: (node: MenuNode | null) => api.delete(node ? pathOf(node) : '/menu'), onSettled });
  return { save, standard };
}
