'use client';
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import type { ColumnChoice } from '@/common/settings/types';
import { backupListQuery, backupQuery, logicQuery, optionsQuery } from './queries';
import type { Compared, OptionFile, OptionValue, Texts } from './types';

export const useOptions = () => useQuery(optionsQuery(api.get));
export const useLogic = () => useQuery(logicQuery(api.get));
export const useBackupList = () => useQuery(backupListQuery(api.get));
/** Asked again each time it is opened: it says what would change now. */
export const useBackup = (id: string) => useQuery({ ...backupQuery(api.get, id), staleTime: 0 });

/** Lists that are open in other tabs follow at once. Records do not: somebody may be editing one. */
const follow = (client: QueryClient) =>
  client.invalidateQueries({ predicate: ({ queryKey: [first, second] }) => first === 'options' || first === 'settings' || second === 'list' });

/** Every change of the options waits for the one before it. */
const scope = { id: 'options' };

const pathOf = (place: string, name: string) => `/options/${encodeURIComponent(place)}/${name}`;

/** Sets columns or a name at one screen, or with null takes back what the company set. One call after the other, for a panel that saves several. */
export function useChangeOption(place: string) {
  const client = useQueryClient();
  return useMutation({
    scope,
    mutationFn: async ({ name, value, locked }: { name: string; value: ColumnChoice[] | Texts | null; locked?: boolean }) => {
      await (value === null ? api.delete(pathOf(place, name)) : api.put(pathOf(place, name), { value, locked }));
    },
    onSettled: () => follow(client),
  });
}

/** Sets the option at one place, or with null lets the place follow the one before it. */
export function useSetOption(place: string, name: string) {
  const client = useQueryClient();
  const path = pathOf(place, name);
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
