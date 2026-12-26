'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { systemApi } from '../session/client';
import type { NewProgram, Program } from './types';

export const usePrograms = () => useQuery({ queryKey: ['system', 'programs'], queryFn: () => systemApi.get<Program[]>('/programs') });

/** The names are those of the menu too, and the buttons are those of the starting roles. */
function useProgramsChanged() {
  const client = useQueryClient();
  return () => Promise.all([['system', 'programs'], ['system', 'starting-roles'], ['menu']].map((queryKey) => client.invalidateQueries({ queryKey })));
}

export function useSaveProgram() {
  const onSettled = useProgramsChanged();
  return useMutation({
    /** What is left out stays as it is. The buttons are sent whole. */
    mutationFn: ({ code, ...change }: Pick<Program, 'code' | 'version'> & Partial<Pick<Program, 'name' | 'names' | 'active' | 'controls'>>) => systemApi.put<Program>(`/programs/${code}`, change),
    onSettled,
  });
}

/** Everything or nothing. */
export function useSavePrograms() {
  const onSettled = useProgramsChanged();
  return useMutation({ mutationFn: (changes: { changed: (Pick<Program, 'code' | 'version'> & Partial<Program>)[]; deleted: Pick<Program, 'code' | 'version'>[] }) => systemApi.post<Program[]>('/programs/changes', changes), onSettled });
}

export function useAddProgram() {
  const onSettled = useProgramsChanged();
  return useMutation({ mutationFn: (program: NewProgram) => systemApi.post<Program>('/programs', program), onSettled });
}
