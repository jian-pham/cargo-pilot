import { ArrowDownIcon, ArrowUpIcon, ListIcon, PlusIcon, Undo2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { RowAction } from '@/common/grid/rowActions';
import { useRecordActions } from '@/common/grid/useRecordActions';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { type NewEntry, newEntryAt } from './new-entry';
import { idOf, moved, type Row, siblingsOf } from '../tree';
import type { MenuChange, MenuNode } from '../types';

type Options = {
  panel: PanelState; nodes: MenuNode[]; canWrite: boolean;
  /** An order or the standard is just being saved. */
  busy: boolean;
  /** Something in the table waits to be saved. */
  waits: boolean;
  toProgram: (program: MenuNode) => void;
  onAdd: (entry: NewEntry) => void; onChange: (changed: MenuChange[]) => void; onUndo: (node: MenuNode) => void;
};

/** What the menu of a row offers besides its record: new entries, its place, and the way back to the standard. */
export function useMenuActions({ panel, nodes, canWrite, busy, waits, toProgram, onAdd, onChange, onUndo }: Options) {
  const t = useTranslations('menuEditor');
  return useRecordActions<Row>(panel, {
    id: ({ node }) => idOf(node),
    more: ({ node }) => {
      const jump: RowAction[] = node.kind === 'PROGRAM'
        ? [{ key: 'program', label: t('toProgram'), icon: ListIcon, run: () => toProgram(node) }] : [];
      if (!canWrite) return jump;
      const siblings = siblingsOf(nodes, node);
      const up = moved(siblings, node, -1);
      const down = moved(siblings, node, 1);
      const entries: RowAction[] = [
        ...(node.kind === 'PROGRAM' ? [] : [{ key: 'add-group', label: t('newGroup'), icon: PlusIcon, run: () => onAdd(newEntryAt(nodes, node)) }]),
        ...(node.kind === 'AREA' ? [{ key: 'add-area', label: t('newArea'), icon: PlusIcon, run: () => onAdd({ kind: 'AREA', parentCode: null, after: node }) }] : []),
        { key: 'up', label: t('up'), icon: ArrowUpIcon, disabled: waits || up.length === 0, run: () => onChange(up) },
        { key: 'down', label: t('down'), icon: ArrowDownIcon, disabled: waits || down.length === 0, run: () => onChange(down) },
        ...jump,
        ...(!node.own && node.changed.length > 0 ? [{ key: 'standard', label: t('standard'), icon: Undo2Icon, disabled: waits, run: () => onUndo(node) }] : []),
      ];
      return entries.map((entry) => ({ ...entry, disabled: busy || entry.disabled }));
    },
  });
}
