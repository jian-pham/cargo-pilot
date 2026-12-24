'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { systemApi } from '../session/client';
import type { Program } from './types';

export const usePrograms = () => useQuery({ queryKey: ['system', 'programs'], queryFn: () => systemApi.get<Program[]>('/programs') });

export function useSaveProgram() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ code, nameEn, nameVi, active, version }: Pick<Program, 'code' | 'nameEn' | 'nameVi' | 'active' | 'version'>) =>
      systemApi.put<Program>(`/programs/${code}`, { nameEn, nameVi, active, version }),
    // The names are those of the menu too.
    onSettled: () => Promise.all([['system', 'programs'], ['menu']].map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}
