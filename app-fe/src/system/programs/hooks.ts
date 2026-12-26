'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { useMenuNodes } from '@/common/menu/hooks';
import { nameIn } from '@/common/menu/names';
import { systemApi } from '../session/client';
import type { NewProgram, Program } from './types';

export const usePrograms = () => useQuery({ queryKey: ['system', 'programs'], queryFn: () => systemApi.get<Program[]>('/programs') });

/** What programs are called in the standard menu, for the reader. Until the menu is known, their main names. */
export function useProgramNames() {
  const locale = useLocale();
  const programs = usePrograms().data?.data;
  const nodes = useMenuNodes(systemApi).data?.data;
  return useMemo(() => {
    const names = new Map(programs?.map(({ code, name }) => [code, name]));
    for (const node of nodes ?? []) if (node.kind === 'PROGRAM') names.set(node.code, nameIn(node, locale));
    return (code: string) => names.get(code) ?? code;
  }, [programs, nodes, locale]);
}

/** The menu follows the names, and the buttons are those of the starting roles. */
function useProgramsChanged() {
  const client = useQueryClient();
  return () => Promise.all([['system', 'programs'], ['system', 'starting-roles'], ['menu']].map((queryKey) => client.invalidateQueries({ queryKey })));
}

export function useSaveProgram() {
  const onSettled = useProgramsChanged();
  return useMutation({
    /** What is left out stays as it is. The buttons are sent whole. */
    mutationFn: ({ code, ...change }: Pick<Program, 'code' | 'version'> & Partial<Pick<Program, 'name' | 'active' | 'controls'>>) => systemApi.put<Program>(`/programs/${code}`, change),
    onSettled,
  });
}

/** Everything or nothing. */
export function useSavePrograms() {
  const onSettled = useProgramsChanged();
  return useMutation({ mutationFn: (changes: { changed: (Pick<Program, 'code' | 'version'> & Partial<Pick<Program, 'name' | 'active'>> & { newCode?: string })[]; deleted: Pick<Program, 'code' | 'version'>[] }) => systemApi.post<Program[]>('/programs/changes', changes), onSettled });
}

export function useAddProgram() {
  const onSettled = useProgramsChanged();
  return useMutation({ mutationFn: (program: NewProgram) => systemApi.post<Program>('/programs', program), onSettled });
}
