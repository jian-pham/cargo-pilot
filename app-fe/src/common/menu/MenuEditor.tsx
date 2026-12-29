'use client';
import { Undo2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { useLanguages } from '@/common/languages/hooks';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { TableButtons } from '@/common/grid/TableButtons';
import { useTableEditing } from '@/common/grid/tableEditing';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { ListWithPanel } from '@/common/components/record/ListWithPanel';
import { SearchForm } from '@/common/form/SearchForm';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { type MenuApi, useMenuChanges, useMenuNodes } from './hooks';
import { MenuEntryPanel } from './editor/MenuEntryPanel';
import { nameIn } from './names';
import { blankRow, isNewNode, type NewEntry, newEntryAt, tableChanges } from './editor/new-entry';
import { dropped, idOf, keyOf, parentOf, type Row, rowsOf } from './tree';
import type { MenuChange, MenuNode } from './types';
import { useLevels } from './useLevels';
import { useMenuActions } from './editor/useMenuActions';
import { useMenuColumns } from './editor/useMenuColumns';
import { useTreeRows } from './useTreeRows';
import { type Viewer, ViewerSelect } from './editor/ViewerSelect';

const NONE: MenuNode[] = [];
const keyOfRow = ({ node }: Row) => keyOf(node);

type Props = {
  api: MenuApi;
  /** The own codes of this administrator start with it: `S_` in the standard, `X_` in a company. */
  prefix: string;
  canWrite: boolean;
  /** The standard has no call to undo everything at once. */
  canReset: boolean;
  viewer: Viewer;
  /** The entry that is open beside the tree, by its `idOf`. The levels above it are opened. */
  panel: PanelState;
  /** What the site puts around the list, such as the head of a page. */
  frame?: (list: ReactNode) => ReactNode;
  /** The way to a program in the list of programs. */
  toProgram: (program: MenuNode) => void;
};

/**
 * The menu as a tree in one grid. Both administrators arrange theirs with it; only the calls differ. Cells are edited and saved together
 * (ADR 0030), and so are entries deleted. The order and going back to standard are saved at once, and rest while something waits.
 */
export function MenuEditor({ api, prefix, canWrite, canReset, viewer, panel, frame = (list) => list, toProgram }: Props) {
  const t = useTranslations('menuEditor');
  const common = useTranslations('common');
  const locale = useLocale();
  const languages = useLanguages();
  const query = useMenuNodes(api);
  const { save, standard } = useMenuChanges(api);
  /** Its refusal belongs to the table, which shows it. */
  const { save: saveTable } = useMenuChanges(api);
  const [search, setSearch] = useState('');
  /** Whether the whole menu shall go back to standard. */
  const [asking, setAsking] = useState(false);
  const nodes = query.data?.data;
  const { role, sees } = viewer;
  const target = nodes?.find((node) => idOf(node) === panel.id);
  const levels = useLevels(nodes, target);
  const { open } = levels;
  const nameOf = (node: MenuNode) => nameIn(node, locale);
  const busy = save.isPending || standard.isPending;
  const failure = save.error ?? standard.error;
  const table = useTableEditing<Row>({
    rowKey: keyOfRow, name: ({ node }) => node.name || (isNewNode(node) ? '' : node.code),
    canDelete: ({ node }) => canWrite && node.own && !busy, deleteText: t('deleteText'),
    submit: async ({ added, changed, before, deleted }) => {
      const nodesOf = (some: Row[]) => some.map(({ node }) => node);
      await saveTable.mutateAsync(tableChanges(nodes!, { added: nodesOf(added), changed: nodesOf(changed), before: nodesOf(before), deleted: nodesOf(deleted) }));
      if (deleted.some(({ node }) => idOf(node) === panel.id)) panel.close();
      // What went into another level is not lost from sight.
      for (const node of nodesOf([...added, ...changed.filter(({ node }, i) => node.parentCode !== before[i]!.node.parentCode)])) {
        const holder = parentOf(nodes!, node);
        if (holder) { levels.lead(holder); levels.add([keyOf(holder)]); }
      }
    },
  });
  /** Its other ways to save would act on what is not there yet, or make what waits out of date. */
  const waits = table.count > 0;
  const draw = useCallback((kept: ReadonlySet<string>, added: Row[]) => (
    rowsOf([...(nodes ?? NONE), ...added.map(({ node }) => node)], open, search, role === null || !sees ? null : ({ code }) => sees(code), kept)
  ), [nodes, open, search, role, sees]);
  const tree = useTreeRows({ table, draw });
  const rows = !nodes || (role !== null && !sees) ? undefined : { data: tree.rows, meta: null };
  /** The entry that a search was given up for, once, so that the row of a link is there. */
  const [found, setFound] = useState('');
  if (panel.id !== found && (target || !panel.id)) {
    setFound(panel.id);
    if (target && search && !rows?.data.some(({ node }) => node === target)) setSearch('');
  }

  const change = (changed: MenuChange[]) => { standard.reset(); save.mutate({ changed }); };
  /** With the entries that wait, among which a new one may stand. */
  const every = [...(nodes ?? NONE), ...tree.added.map(({ node }) => node)];
  const add = (next: NewEntry) => {
    save.reset();
    standard.reset();
    if (next.parentCode !== null) levels.add([keyOf({ kind: 'AREA', code: next.parentCode })]);
    table.addRow((n) => blankRow(every, next, n));
  };
  const undo = (node: MenuNode | null) => { save.reset(); standard.mutate(node); };

  const columns = useMenuColumns({ nodes: nodes ?? NONE, languages, prefix, canWrite, busy, sending: table.sending, now: tree.now, onFlip: levels.flip });
  const actions = useMenuActions({ panel, nodes: nodes ?? NONE, canWrite, busy, waits, toProgram, onAdd: add, onChange: change, onUndo: undo });
  const next = newEntryAt(every, rows?.data.find((row) => keyOfRow(row) === table.chosen)?.node);
  const into = nodes?.find(({ kind, code }) => kind === 'AREA' && code === next.parentCode);
  const differs = nodes?.some((node) => node.own || node.changed.length > 0) ?? false;
  const list = (
    <>
      <SearchForm q={search} onSearch={setSearch}>
        <ViewerSelect viewer={viewer} />
        {canWrite && canReset && differs && <Button variant="outline" size="icon" data-testid="action-standard-all" disabled={busy || waits} aria-label={t('standardAll')} title={waits ? common('saveFirst') : t('standardAll')} onClick={() => setAsking(true)}><Undo2Icon aria-hidden /></Button>}
        {canWrite && (
          <TableButtons table={table} rows={rows?.data}
            add={{ run: () => add(next), disabled: !nodes, name: t(into ? 'newGroup' : 'newArea'), hint: into && t('newGroupIn', { name: nameOf(into) }) }} />
        )}
      </SearchForm>
      {role !== null && <Notice tone="info">{t('viewerText')}</Notice>}
      {failure && <FailureNotice error={failure} />}
      {tree.added.length > 0 && <Notice tone="info">{t('codeText', { prefix })}</Notice>}
      <CargoListGrid columns={columns} query={{ ...query, data: rows }} rowKey={keyOfRow} actions={actions} table={canWrite ? table : undefined}
        // Among the rows that a search or a role leaves out, nobody could see where it lands.
        onMove={canWrite && role === null && !search ? ({ node }, { node: to }, position) => {
          if (waits) return void import('@/common/ui/sonner').then(({ toast }) => toast.info(common('saveFirst')));
          const changes = dropped(rows!.data, nodes!, node, to, position);
          if (!busy && changes.length) change(changes);
        } : undefined}
        toRow={target && keyOf(target)} empty={t(search ? 'noMatch' : 'nothingSeen', { q: search })} />
      <ConfirmDialog open={asking} title={t('standardAllTitle')} text={t('standardAllText')} action={t('standardAll')}
        onCancel={() => setAsking(false)} onConfirm={() => { undo(null); setAsking(false); }} />
    </>
  );
  return (
    <ListWithPanel panel={panel} record={<MenuEntryPanel panel={panel} api={api} />}>
      {frame(list)}
    </ListWithPanel>
  );
}
