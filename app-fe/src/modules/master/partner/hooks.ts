'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { partnerListQuery, partnerQuery } from './queries';
import type { Partner, PartnerInput } from './types';

/** The page shown stays until the next one has arrived. */
export const usePartnerList = (q: string, page: number) =>
  useQuery({ ...partnerListQuery(api.get, q, page), placeholderData: keepPreviousData });

/**
 * `new` is a record that does not exist yet, so nothing is loaded. A record is forgotten when its form closes:
 * an edit must start from the version the backend holds now, not from one five minutes old.
 */
export const usePartner = (id: string) => useQuery({ ...partnerQuery(api.get, id), enabled: id !== 'new', gcTime: 0 });

/** Creates when `id` is null, otherwise changes that record. */
export function useSavePartner(id: number | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: PartnerInput) => (id === null ? api.post<Partner>('/partners', body) : api.put<Partner>(`/partners/${id}`, body)),
    onSuccess: (answer) => {
      client.setQueryData(partnerQuery(api.get, String(answer.data.id)).queryKey, answer);
      void client.invalidateQueries({ queryKey: ['partners', 'list'] });
    },
  });
}
