'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTableSaveKey } from '@/common/api/saveKey';
import type { PageQuery } from '@/common/api/types';
import { systemApi } from '../session/client';
import type { MadeLink } from '@/common/components/OneTimeLink';
import type { Administrator, AdministratorsSaved } from './types';

const KEY = ['system', 'administrators'];

export const useAdministrators = (query: PageQuery) =>
  useQuery({ queryKey: [...KEY, 'list', query], queryFn: () => systemApi.get<Administrator[]>('/administrators', query), placeholderData: keepPreviousData });

/** Who is signed in. The frame has already asked for it. */
export const useOwnLoginId = () =>
  useQuery({ queryKey: ['system', 'context'], queryFn: () => systemApi.get<{ loginId: string; displayName: string }>('/context') }).data?.data.loginId;

/** Forgotten when its panel closes, so that it is always read anew. */
export const useAdministrator = (id: string) =>
  useQuery({ queryKey: [...KEY, 'one', id], queryFn: () => systemApi.get<Administrator>(`/administrators/${id}`), gcTime: 0 });

/** Everything or nothing. Whoever is added comes with a link. `gcTime` 0: the links do not stay in memory. */
export function useSaveAdministrators() {
  const client = useQueryClient();
  const key = useTableSaveKey();
  return useMutation({
    mutationFn: ({ added, changed }: { added: Administrator[]; changed: Administrator[] }) => systemApi.create<AdministratorsSaved>('/administrators/changes', {
      added: added.map(({ loginId, displayName }) => ({ loginId, displayName })),
      changed: changed.map(({ id, displayName, active, version }) => ({ id, displayName, active, version })),
    }, key),
    // Resolves when the list has it too.
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [...KEY, 'one'] });
      return client.invalidateQueries({ queryKey: [...KEY, 'list'] });
    },
    gcTime: 0,
  });
}

/** Asks for nothing again: a link for oneself ends the own session, and the next call would leave the page before it is copied. */
export const usePasswordLink = () =>
  useMutation({ mutationFn: ({ id }: Administrator) => systemApi.post<MadeLink>(`/administrators/${id}/password-link`), gcTime: 0 });
