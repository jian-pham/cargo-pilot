'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { useSaveKey } from '@/common/api/saveKey';
import type { ListSearch } from '@/common/navigation/address';
import { officeListQuery, officeQuery } from './queries';
import type { Office, OfficeInput } from './types';

export const useOfficeList = (search: ListSearch) => useQuery({ ...officeListQuery(api.get, search), placeholderData: keepPreviousData });

/** Forgotten when its form closes: an edit starts from the version the backend holds now. */
export const useOffice = (id: string) => useQuery({ ...officeQuery(api.get, id), enabled: id !== 'new', gcTime: 0 });

/** Creates when nothing is saved yet. The context is asked again: its clock may be the one of this office. */
export function useSaveOffice(saved: Office | null) {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: ({ code, ...input }: OfficeInput) => (saved
      ? api.put<Office>(`/offices/${saved.id}`, { ...input, version: saved.version })
      : api.create<Office>('/offices', { code, name: input.name, timeZone: input.timeZone }, key)),
    onSuccess: (answer) => {
      client.setQueryData(officeQuery(api.get, String(answer.data.id)).queryKey, answer);
      for (const queryKey of [['offices', 'list'], ['context']]) void client.invalidateQueries({ queryKey });
    },
  });
}
