'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { useTableEditing } from '@/common/grid/tableEditing';
import { useMenuNodes } from '@/common/menu/hooks';
import { holding, programKey, programRows } from '@/common/menu/program-tree';
import { keyOf } from '@/common/menu/tree';
import type { MenuNode } from '@/common/menu/types';
import { useLevels } from '@/common/menu/useLevels';
import { useTreeRows } from '@/common/menu/useTreeRows';
import { shownCode } from '@/common/navigation/address';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { systemApi } from '../session/client';
import { usePrograms, useSavePrograms } from './hooks';
import { blankProgram, type EditedRow, withNew } from './new-program';
import { isGone, toSend, turningOffQuestion } from './program-changes';

const NONE: MenuNode[] = [];

/** All programs below their areas and groups, and what is typed in the table and waits for Save. `q` is what is searched for. */
export function useProgramTree(panel: PanelState, q: string) {
  const t = useTranslations('programs');
  const query = usePrograms();
  const menu = useMenuNodes(systemApi);
  const save = useSavePrograms();
  const all = query.data?.data;
  // Without the menu the programs are still there, only not as a tree.
  const nodes = menu.data?.data ?? (menu.isError ? NONE : undefined);
  const levels = useLevels(nodes, nodes?.find(({ kind, code }) => kind === 'PROGRAM' && code === panel.id));
  const { open } = levels;
  /** The program that was just added, to scroll to. Forgotten once the lines change again, which would scroll back to it. */
  const [landed, land] = useState<string>();
  /** Each went to the end of the group that its code names, and is not lost from sight. */
  const showGroups = (added: EditedRow[]) => {
    for (const { program } of added) {
      const group = nodes?.find(({ kind, code }) => kind === 'GROUP' && code === program!.newCode!.slice(0, 7));
      if (group) { levels.lead(group); levels.add([keyOf(group)]); }
    }
  };
  const table = useTableEditing<EditedRow>({
    rowKey: programKey, name: ({ node, program }) => program?.newCode ?? shownCode(node), question: (changes) => turningOffQuestion(changes, t),
    canDelete: ({ program }) => program?.own === true, deleteText: t('deleteText'),
    submit: async (changes) => {
      await save.mutateAsync(toSend(changes));
      if (isGone(panel.id, changes)) panel.close();
      land(changes.added.at(-1)?.program!.newCode);
      showGroups(changes.added);
    },
  });
  // The place is that of the menu, and the name that of the program: the menu may call it otherwise.
  const shown = useMemo(() => {
    if (!all || !nodes) return undefined;
    const byCode = new Map(all.map((program) => [program.code, program]));
    return holding(nodes, all).map((node) => (node.kind === 'PROGRAM' ? { ...node, name: byCode.get(node.code)?.name ?? node.name, alias: byCode.get(node.code)?.alias, names: {}, icon: null } : node));
  }, [all, nodes]);
  const draw = useCallback((kept: ReadonlySet<string>, added: EditedRow[]) => (
    all && shown ? withNew(programRows(all, shown, open, q, new Set([...kept, ...added.flatMap(({ after }) => after ?? [])])), added) : []
  ), [all, shown, open, q]);
  const tree = useTreeRows({ table, draw });
  const rows = shown && tree.rows;
  /** Its line has changes. What such a program has now may be free after the save, which the backend checks. */
  const waits = (code: string) => table.waiting.some(({ key }) => key === code);
  const chosen = rows?.find((row) => programKey(row) === table.chosen);
  return {
    table, all, nodes, landed, waits, rows,
    /** The rows, or why they are not here, for the list. */
    query: { ...query, data: rows && { data: rows, meta: null }, refetch: () => Promise.all([query.refetch(), menu.refetch()]) },
    /** The line that the user is on. */
    chosen,
    /** Whether new lines wait. */
    hasNew: tree.added.length > 0,
    now: tree.now,
    /** Opens or closes an area or group. */
    flip: (node: MenuNode) => { land(undefined); levels.flip(node); },
    add: () => { land(undefined); table.addRow((n) => blankProgram(chosen && waits(chosen.node.code) ? { ...chosen, program: undefined } : chosen, n)); },
  };
}
export type ProgramTree = ReturnType<typeof useProgramTree>;
