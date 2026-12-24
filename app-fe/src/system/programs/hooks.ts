'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { systemApi } from '../session/client';
import type { Program } from './types';

export const usePrograms = () => useQuery({ queryKey: ['system', 'programs'], queryFn: () => systemApi.get<Program[]>('/programs') });

export function useSaveProgram() {
  const client = useQueryClient();
  return useMutation({
    /** What is left out stays as it is. */
    mutationFn: ({ code, ...change }: Pick<Program, 'code' | 'version'> & Partial<Pick<Program, 'name' | 'names' | 'active'>>) => systemApi.put<Program>(`/programs/${code}`, change),
    // The names are those of the menu too.
    onSettled: () => Promise.all([['system', 'programs'], ['menu']].map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}
