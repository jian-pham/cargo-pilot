'use client';
import { ArrowDownIcon, ArrowUpIcon, ListIcon, PlusIcon, Undo2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { useLanguages } from '@/common/languages/hooks';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { CellSwitch } from '@/common/grid/CellSwitch';
import { TableButtons } from '@/common/grid/TableButtons';
import { useTableEditing } from '@/common/grid/tableEditing';
import type { RowAction } from '@/common/grid/rowActions';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { Notice } from '@/common/components/Notice';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { shownCode } from '@/common/navigation/address';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { type MenuApi, useMenuChanges, useMenuNodes } from './hooks';
import { iconOf, MENU_ICONS, NO_ICON } from './icons';
import { MenuEntryPanel } from './MenuEntryPanel';
import { nameIn, namesEdit, namesLine } from './names';
import { blankRow, intoLevel, isNewNode, type NewEntry, newEntryAt, tableChanges, wrongCode } from './new-entry';
import { TreeName } from './TreeName';
import { childrenOf, dropped, idOf, keyOf, moved, parentOf, type Row, rowsOf, siblingsOf } from './tree';
import type { MenuChange, MenuNode } from './types';
import { useLevels } from './useLevels';
import { useTreeRows } from './useTreeRows';

/** What was changed or added here is only of use to developers, so only their build has the column (`NEXT_PUBLIC_TRIAL`). */
const SHOWS_STATE = process.env.NEXT_PUBLIC_TRIAL === 'on';

const NONE: MenuNode[] = [];
const keyOfRow = ({ node }: Row) => keyOf(node);

type Props = {
  api: MenuApi;
  /** The own codes of this administrator start with it: `S_` in the standard, `X_` in a company. */
  prefix: string;
  canWrite: boolean;
  /** The standard has no call to undo everything at once. */
  canReset: boolean;
  /** Shows the menu as somebody with this role sees it. `sees` is null while its rights are on their way. */
  viewer: { roles: { value: string; label: string }[]; role: string | null; onRole: (role: string | null) => void; sees: ((program: string) => boolean) | null };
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
  const errorText = useErrorText();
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

  const areas = childrenOf(nodes ?? [], null);
  const choicesOf = (level: MenuNode[]) => level.map((one) => ({ value: one.code, label: nameOf(one) }));
  const holderOf = (node: MenuNode) => { const holder = parentOf(nodes ?? [], node); return holder && nameOf(holder); };
  const put = (row: Row, fields: Partial<MenuNode>): Row => ({ ...row, node: { ...row.node, ...fields } });
  /** A row that is just being moved gets another version, so nothing is typed over it. */
  const free = () => !busy;
  const columns: ListColumn<Row>[] = [
    {
      key: 'name', header: common('name'), minWidth: 210, onNew: true, cell: (row) => <TreeName row={row} now={tree.now(row)} muted={row.node.hidden} onFlip={levels.flip} />,
      edit: { value: ({ node }) => node.name, required: true, most: 100, when: free, put: (row, name) => put(row, { name }) },
    },
    { key: 'names', header: common('otherNames'), width: 250, cell: ({ node }) => namesLine(node.names), edit: { ...namesEdit<Row>(languages, common('language'), ({ node }) => node.names, (row, names) => put(row, { names })), when: free } },
    {
      key: 'parentCode', header: t('holder'), width: 160, onNew: true, cell: ({ node }) => holderOf(node),
      edit: {
        value: ({ node }) => node.parentCode ?? '', required: true, when: ({ node }) => !busy && node.kind !== 'AREA', put: (row, parentCode) => ({ ...row, node: intoLevel(row.node, parentCode) }),
        tree: ({ node }) => (node.kind === 'GROUP' ? choicesOf(areas)
          : areas.map((area) => ({ value: area.code, label: nameOf(area), options: choicesOf(childrenOf(nodes ?? [], keyOf(area))) })).filter(({ options }) => options.length > 0)),
      },
    },
    {
      key: 'icon', header: t('icon'), width: 110, onNew: true, cell: ({ node }) => iconOf(node) !== NO_ICON && t(`icons.${iconOf(node)}`),
      // An area always has one.
      edit: { value: ({ node }) => iconOf(node), required: true, when: free, put: (row, icon) => put(row, { icon }), options: ({ node }) => [...(node.kind === 'AREA' ? [] : [NO_ICON]), ...Object.keys(MENU_ICONS)].map((name) => ({ value: name, label: t(`icons.${name}`) })) },
    },
    {
      key: 'code', header: t('code'), width: 130, onNew: true, cell: ({ node }) => (isNewNode(node) ? <span className="
        text-muted-foreground
      ">{prefix}</span> : shownCode(node)),
      edit: { value: ({ node }) => (isNewNode(node) ? prefix : node.code), put: (row, code) => put(row, { code }), required: true, most: 22, upperCase: true, when: (_, isNew) => isNew, check: (code, { node }) => wrongCode(nodes ?? [], node.kind, prefix, code) },
    },
    ...(SHOWS_STATE ? [{
      key: 'state', header: t('state'), width: 130,
      cell: ({ node }: Row) => (node.own ? <StatusLabel tone="info">{t('own')}</StatusLabel> : node.changed.length > 0 && <StatusLabel tone="warning">{t('changed')}</StatusLabel>),
    }] : []),
    {
      key: 'shown', header: t('shown'), width: 80, onNew: true,
      cell: ({ node }) => <CellSwitch checked={!node.hidden} disabled={!canWrite || busy || table.sending || node.fixed} aria-label={t('showEntry', { name: nameOf(node) })} data-testid={`shown-${node.code}`} />,
      edit: { toggle: true, field: 'hidden', value: ({ node }) => String(!node.hidden), when: ({ node }) => !busy && !node.fixed, put: (row, shown) => put(row, { hidden: shown !== 'true' }) },
    },
  ];
  const actions = useRecordActions<Row>(panel, {
    id: ({ node }) => idOf(node),
    more: ({ node }) => {
      const jump: RowAction[] = node.kind === 'PROGRAM'
        ? [{ key: 'program', label: t('toProgram'), icon: ListIcon, run: () => toProgram(node) }] : [];
      if (!canWrite) return jump;
      const siblings = siblingsOf(nodes ?? [], node);
      const up = moved(siblings, node, -1);
      const down = moved(siblings, node, 1);
      const entries: RowAction[] = [
        ...(node.kind === 'PROGRAM' ? [] : [{ key: 'add-group', label: t('newGroup'), icon: PlusIcon, run: () => add(newEntryAt(nodes ?? [], node)) }]),
        ...(node.kind === 'AREA' ? [{ key: 'add-area', label: t('newArea'), icon: PlusIcon, run: () => add({ kind: 'AREA', parentCode: null, after: node }) }] : []),
        { key: 'up', label: t('up'), icon: ArrowUpIcon, disabled: waits || up.length === 0, run: () => change(up) },
        { key: 'down', label: t('down'), icon: ArrowDownIcon, disabled: waits || down.length === 0, run: () => change(down) },
        ...jump,
        ...(!node.own && node.changed.length > 0 ? [{ key: 'standard', label: t('standard'), icon: Undo2Icon, disabled: waits, run: () => undo(node) }] : []),
      ];
      return entries.map((entry) => ({ ...entry, disabled: busy || entry.disabled }));
    },
  });

  const next = newEntryAt(every, rows?.data.find((row) => keyOfRow(row) === table.chosen)?.node);
  const into = nodes?.find(({ kind, code }) => kind === 'AREA' && code === next.parentCode);
  const everybody = { value: null, label: t('everything') };
  const differs = nodes?.some((node) => node.own || node.changed.length > 0) ?? false;
  const list = (
    <>
      <SearchForm q={search} onSearch={setSearch}>
        <Select items={[everybody, ...viewer.roles]} value={role} onValueChange={viewer.onRole}>
          <SelectTrigger data-testid="viewer" aria-label={t('viewer')} className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {[everybody, ...viewer.roles].map(({ value, label }) => <SelectItem key={value ?? ''} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        {canWrite && canReset && differs && <Button variant="outline" size="icon" data-testid="action-standard-all" disabled={busy || waits} aria-label={t('standardAll')} title={waits ? common('saveFirst') : t('standardAll')} onClick={() => setAsking(true)}><Undo2Icon aria-hidden /></Button>}
        {canWrite && (
          <TableButtons table={table} rows={rows?.data}
            add={{ run: () => add(next), disabled: !nodes, name: t(into ? 'newGroup' : 'newArea'), hint: into && t('newGroupIn', { name: nameOf(into) }) }} />
        )}
      </SearchForm>
      {role !== null && <Notice tone="info">{t('viewerText')}</Notice>}
      {failure && <Notice tone="error">{errorText.message(failure)}</Notice>}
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
