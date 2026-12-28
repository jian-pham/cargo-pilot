'use client';
import { keepPreviousData, type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from '@/common/api/client';
import { useSaveKey } from '@/common/api/saveKey';
import type { ListSearch } from '@/common/navigation/address';
import type { Places } from '@/common/rights/types';
import { useAppContext } from '../hooks';
import { controlsQuery, roleListQuery, roleQuery } from './queries';
import type { Role, RoleControls, RoleInput } from './types';

export const useRoleList = (search: ListSearch) => useQuery({ ...roleListQuery(api.get, search), placeholderData: keepPreviousData });

/** The table of one role, or an empty one for `null`. Forgotten when its form closes: an edit starts from the version the backend holds now. */
export function useRoleControls(id: string | null, enabled = true) {
  const one = useQuery({ ...roleQuery(api.get, id ?? ''), enabled: enabled && id !== null, gcTime: 0 });
  const none = useQuery({ ...controlsQuery(api.get), enabled: enabled && id === null, gcTime: 0 });
  return id === null ? none : one;
}

/** Users show their roles. The context is asked again: the role may be one of the user who is signed in. */
function refresh(client: QueryClient) {
  for (const queryKey of [['roles', 'list'], ['roles', 'choices'], ['users'], ['context']]) void client.invalidateQueries({ queryKey });
}

/**
 * Creates when nothing is saved yet. Otherwise the name and the controls are two calls, and only what changed is sent. `onRenamed` hears of
 * the first, whose new version counts also when the second is refused.
 */
export function useSaveRole(saved: RoleControls | null, onRenamed: (role: Role) => void) {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: async ({ input, changed }: { input: RoleInput; changed: { name: boolean; controls: boolean } }): Promise<RoleControls> => {
      if (!saved) return (await api.create<RoleControls>('/roles', input, key)).data;
      let { role } = saved;
      if (changed.name) {
        role = (await api.put<Role>(`/roles/${role.id}`, { name: input.name, version: role.version })).data;
        onRenamed(role);
      }
      if (!changed.controls) return { ...saved, role };
      return (await api.put<RoleControls>(`/roles/${role.id}/controls`, { controls: input.controls, version: role.version })).data;
    },
    onSuccess: (data) => { client.setQueryData(roleQuery(api.get, String(data.role.id)).queryKey, { data, meta: null }); },
    onSettled: () => refresh(client),
  });
}

/** The role as the backend holds it now, for a form that starts over. */
export function useLatestRole() {
  const client = useQueryClient();
  // `gcTime` too, or the role would be kept after its form is closed, and opened again as it was then.
  return useMutation({ mutationFn: (id: number) => client.fetchQuery({ ...roleQuery(api.get, String(id)), staleTime: 0, gcTime: 0 }) });
}

/** Where the screens stand in the menu, as far as this user can open them. */
export function usePlaces(): Places | undefined {
  const { data, isError } = useAppContext({ refetchOnMount: false });
  const programs = data?.data.programs;
  return useMemo(() => (programs ? new Map(programs.map(({ code, area, group }) => [code, { area, group }])) : isError ? new Map() : undefined), [programs, isError]);
}

export function useDeleteRole() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: number) => api.delete(`/roles/${id}`), onSuccess: () => refresh(client) });
}
