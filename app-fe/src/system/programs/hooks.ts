'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { useMenuNodes } from '@/common/menu/hooks';
import { nameIn } from '@/common/menu/names';
import { systemApi } from '../session/client';
import type { ProgramButtons, Settings } from './button-settings';
import type { Program } from './types';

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

type Typed = Pick<Program, 'code' | 'name'> & { url: string };
/** What is left out stays as it is. An empty `url` takes it away. */
type Changed = Pick<Program, 'code' | 'version'> & Partial<Pick<Program, 'name' | 'active'>> & { newCode?: string; url?: string };

/** Everything or nothing. */
export function useSavePrograms() {
  const onSettled = useProgramsChanged();
  return useMutation({ mutationFn: (changes: { added: Typed[]; changed: Changed[]; deleted: Pick<Program, 'code' | 'version'>[] }) => systemApi.post<Program[]>('/programs/changes', changes), onSettled });
}

/** Never from before: the version of the program is in it, and every save of the table gives it another one. */
export const useProgramButtons = (code: string) => useQuery({ queryKey: ['system', 'program-buttons', code], queryFn: () => systemApi.get<ProgramButtons>(`/programs/${code}/buttons`), gcTime: 0 });

/** All buttons of one program at once. `controls` only for a program that was added. */
export function useSaveProgramButtons(code: string) {
  const client = useQueryClient();
  const onSettled = useProgramsChanged();
  return useMutation({
    mutationFn: (settings: Omit<Settings, 'controls'> & { version: number; controls: Settings['controls'] | null }) => systemApi.put<ProgramButtons>(`/programs/${code}/buttons`, settings),
    onSuccess: (answer) => client.setQueryData(['system', 'program-buttons', code], answer),
    onSettled,
  });
}
