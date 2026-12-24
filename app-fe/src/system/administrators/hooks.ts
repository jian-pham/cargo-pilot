'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PageQuery } from '@/common/api/types';
import { systemApi } from '../session/client';
import type { MadeLink } from '@/common/components/OneTimeLink';
import type { Administrator, NewAdministrator } from './types';

const KEY = ['system', 'administrators'];

export const useAdministrators = (query: PageQuery) =>
  useQuery({ queryKey: [...KEY, 'list', query], queryFn: () => systemApi.get<Administrator[]>('/administrators', query), placeholderData: keepPreviousData });

/** Who is signed in. The frame has already asked for it. */
export const useOwnLoginId = () =>
  useQuery({ queryKey: ['system', 'context'], queryFn: () => systemApi.get<{ loginId: string; displayName: string }>('/context') }).data?.data.loginId;

/** Forgotten when its panel closes: an edit starts from the version the backend holds now. */
export const useAdministrator = (id: string) =>
  useQuery({ queryKey: [...KEY, 'one', id], queryFn: () => systemApi.get<Administrator>(`/administrators/${id}`), gcTime: 0 });

type Input = { administrator: Administrator | null; loginId: string; displayName: string; active: boolean };
type Saved = { administrator: Administrator; made?: MadeLink };

/** Creates without an `administrator`, which also brings a link, otherwise changes that one. `gcTime` 0: the link does not stay in memory. */
export function useSaveAdministrator() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ administrator, loginId, displayName, active }: Input): Promise<Saved> => {
      if (administrator) {
        return { administrator: (await systemApi.put<Administrator>(`/administrators/${administrator.id}`, { displayName, active, version: administrator.version })).data };
      }
      const { administrator: created, ...made } = (await systemApi.post<NewAdministrator>('/administrators', { loginId, displayName })).data;
      return { administrator: created, made };
    },
    // Resolves when the list has it too.
    onSuccess: (saved) => {
      client.setQueryData([...KEY, 'one', String(saved.administrator.id)], { data: saved.administrator, meta: null });
      return client.invalidateQueries({ queryKey: [...KEY, 'list'] });
    },
    gcTime: 0,
  });
}

/** Asks for nothing again: a link for oneself ends the own session, and the next call would leave the page before it is copied. */
export const usePasswordLink = () =>
  useMutation({ mutationFn: ({ id }: Administrator) => systemApi.post<MadeLink>(`/administrators/${id}/password-link`), gcTime: 0 });
