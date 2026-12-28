'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { useTableSaveKey } from '@/common/api/saveKey';
import { useMenuNodes } from '@/common/menu/hooks';
import { nameIn } from '@/common/menu/names';
import { systemApi } from '../session/client';
import type { ProgramButtons, Settings } from './button-settings';
import type { ProgramRules, Rule, RuleVersion, Trial, TrialAnswer } from './rule-settings';
import type { TenantRow } from '../tenants/types';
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
  const key = useTableSaveKey();
  const onSettled = useProgramsChanged();
  return useMutation({ mutationFn: (changes: { added: Typed[]; changed: Changed[]; deleted: Pick<Program, 'code' | 'version'>[] }) => systemApi.create<Program[]>('/programs/changes', changes, key), onSettled });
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

/** Never from before, as the buttons: the number of the version is in it. */
export const useProgramRules = (code: string) => useQuery({ queryKey: ['system', 'program-rules', code], queryFn: () => systemApi.get<ProgramRules>(`/programs/${code}/rules`), gcTime: 0 });

/** All rules of one program at once. */
export function useSaveProgramRules(code: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (settings: { number: number; rules: Rule[] }) => systemApi.put<ProgramRules>(`/programs/${code}/rules`, settings),
    onSuccess: (answer) => {
      client.setQueryData(['system', 'program-rules', code], answer);
      void client.invalidateQueries({ queryKey: ['system', 'rule-versions', code] });
      void client.invalidateQueries({ queryKey: ['system', 'log'] });
    },
  });
}

export const useRuleVersions = (code: string, rule: number) =>
  useQuery({ queryKey: ['system', 'rule-versions', code, rule], queryFn: () => systemApi.get<RuleVersion[]>(`/programs/${code}/rules/${rule}/versions`), gcTime: 0 });

/** What a rule would do to these values. Nothing is saved. */
export const useTryRule = (code: string) => useMutation({ mutationFn: (trial: Trial) => systemApi.post<TrialAnswer>(`/programs/${code}/rules/try`, trial) });

/** Code and name of every company, for a list to tick. */
export const useCompanies = () => useQuery({ queryKey: ['system', 'tenants', 'choices'], queryFn: () => systemApi.get<Pick<TenantRow, 'code' | 'name'>[]>('/tenants', { size: 200 }) });
