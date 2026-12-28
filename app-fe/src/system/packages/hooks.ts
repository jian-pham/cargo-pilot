'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTableSaveKey } from '@/common/api/saveKey';
import type { PageQuery } from '@/common/api/types';
import { systemApi } from '../session/client';
import type { Package } from './types';

const KEY = ['system', 'packages'];

export const usePackages = (query: PageQuery) =>
  useQuery({ queryKey: [...KEY, 'list', query], queryFn: () => systemApi.get<Package[]>('/packages', query), placeholderData: keepPreviousData });

/** Forgotten when its panel closes, so that it is always read anew. */
export const usePackage = (id: string) =>
  useQuery({ queryKey: [...KEY, 'one', id], queryFn: () => systemApi.get<Package>(`/packages/${id}`), gcTime: 0 });

/** Everything or nothing. A new name also shows in the tenants, and the programs count their packages. */
export function useSavePackages() {
  const client = useQueryClient();
  const key = useTableSaveKey();
  return useMutation({
    mutationFn: ({ added, changed }: { added: Package[]; changed: Package[] }) => systemApi.create<Package[]>('/packages/changes', {
      added: added.map(({ code, name, maxUsers, programs }) => ({ code, name, maxUsers, programs })),
      changed: changed.map(({ id, name, maxUsers, programs, version }) => ({ id, name, maxUsers, programs, version })),
    }, key),
    // Resolves when the list has it too.
    onSuccess: () => {
      for (const queryKey of [['system', 'tenants'], ['system', 'programs'], [...KEY, 'one']]) void client.invalidateQueries({ queryKey });
      return client.invalidateQueries({ queryKey: [...KEY, 'list'] });
    },
  });
}
