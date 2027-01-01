'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { useSaveKey } from '@/common/api/saveKey';
import type { ListSearch } from '@/common/navigation/address';
import { blListQuery, blOptionsQuery, blQuery } from './queries';
import type { Bl, BlInput } from './types';

export const useBls = (search: ListSearch) => useQuery({ ...blListQuery(api.get, search), placeholderData: keepPreviousData });
export const useBlOptions = () => useQuery(blOptionsQuery(api.get));
/** Nothing is asked for a new one. Forgotten when its form closes: an edit starts from the version that the backend holds now. */
export const useBl = (id: string | null) => useQuery({ ...blQuery(api.get, id ?? ''), enabled: id !== null, gcTime: 0 });

/** Creates when `id` is null, otherwise changes that one. */
export function useSaveBl(id: number | null) {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: (body: BlInput) => (id === null ? api.create<Bl>('/demo-bls', body, key) : api.put<Bl>(`/demo-bls/${id}`, body)),
    onSuccess: (answer) => {
      client.setQueryData(blQuery(api.get, String(answer.data.id)).queryKey, answer);
      void client.invalidateQueries({ queryKey: ['demo-bls', 'list'] });
    },
  });
}

/** As the backend holds it now, for a form that starts over. */
export function useLatestBl() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: number) => client.fetchQuery({ ...blQuery(api.get, String(id)), staleTime: 0, gcTime: 0 }) });
}

export function useDeleteBl() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, version }: Bl) => api.delete(`/demo-bls/${id}?version=${version}`),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['demo-bls', 'list'] }); },
  });
}
