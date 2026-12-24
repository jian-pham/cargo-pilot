'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { systemApi } from '../session/client';
import type { StartingRights, StartingRole } from './types';

const KEY = ['system', 'starting-roles'];
const pathOf = (code: string) => `/starting-roles/${encodeURIComponent(code)}/controls`;

export const useStartingRoles = () => useQuery({ queryKey: [...KEY, 'list'], queryFn: () => systemApi.get<StartingRole[]>('/starting-roles') });

/** Forgotten when its page closes: an edit starts from the version the backend holds now. */
export const useStartingRights = (code: string | null) =>
  useQuery({ queryKey: [...KEY, 'one', code], queryFn: () => systemApi.get<StartingRights>(pathOf(code!)), enabled: code !== null, gcTime: 0 });

export function useSaveStartingRights(saved: StartingRights) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (controls: string[]) => systemApi.put<StartingRights>(pathOf(saved.role.code), { controls, version: saved.version }),
    onSuccess: (answer) => { client.setQueryData([...KEY, 'one', saved.role.code], answer); },
  });
}
