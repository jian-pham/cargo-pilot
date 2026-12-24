'use client';
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { backupListQuery, backupQuery, optionsQuery } from './queries';
import type { Compared, OptionFile, OptionValue } from './types';

export const useOptions = () => useQuery(optionsQuery(api.get));
export const useBackupList = () => useQuery(backupListQuery(api.get));
/** Asked again each time it is opened: it says what would change now. */
export const useBackup = (id: string) => useQuery({ ...backupQuery(api.get, id), staleTime: 0 });

/** Lists that are open in other tabs follow at once. Records do not: somebody may be editing one. */
const follow = (client: QueryClient) =>
  client.invalidateQueries({ predicate: ({ queryKey: [first, second] }) => first === 'options' || first === 'settings' || second === 'list' });

/** Every change of the options waits for the one before it. */
const scope = { id: 'options' };

/** Sets the option at one place, or with null lets the place follow the one before it. */
export function useSetOption(place: string, name: string) {
  const client = useQueryClient();
  const path = `/options/${encodeURIComponent(place)}/${name}`;
  return useMutation({
    scope,
    mutationFn: async (value: OptionValue | null) => { await (value === null ? api.delete(path) : api.put(path, { value })); },
    onSettled: () => follow(client),
  });
}

export const useExportOptions = () => useMutation({ mutationFn: async () => (await api.get<OptionFile>('/options/file')).data });

/** `file` is what stood in the chosen file, whatever that is: the backend says what is wrong with it. */
export const useCompareFile = () => useMutation({ mutationFn: async (file: object) => ({ file, compared: (await api.post<Compared>('/options/file/differences', file)).data }) });

export function useLoadFile() {
  const client = useQueryClient();
  return useMutation({ scope, mutationFn: (body: { file: object; version: number }) => api.put('/options/file', body), onSuccess: () => follow(client) });
}

export function useRestoreBackup(id: string) {
  const client = useQueryClient();
  return useMutation({ scope, mutationFn: (version: number) => api.post(`/options/backups/${id}/restore`, { version }), onSuccess: () => follow(client) });
}
