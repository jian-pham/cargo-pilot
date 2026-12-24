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

/** `gcTime` 0: an answer with a link is not kept in memory after its box is closed. */
export function useAddAdministrator() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { loginId: string; displayName: string }) => systemApi.post<NewAdministrator>('/administrators', input),
    onSuccess: () => { void client.invalidateQueries({ queryKey: KEY }); },
    gcTime: 0,
  });
}

/** The list is asked again after a refusal too: there is no call for one administrator, so it brings the newer version. */
export function useChangeAdministrator({ id, version }: Administrator) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { displayName: string; active: boolean }) => systemApi.put<Administrator>(`/administrators/${id}`, { ...input, version }),
    onSettled: () => { void client.invalidateQueries({ queryKey: KEY }); },
  });
}

/** Asks for nothing again: a link for oneself ends the own session, and the next call would leave the page before it is copied. */
export const usePasswordLink = () =>
  useMutation({ mutationFn: ({ id }: Administrator) => systemApi.post<MadeLink>(`/administrators/${id}/password-link`), gcTime: 0 });
