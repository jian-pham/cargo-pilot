'use client';
import { ArrowDownIcon, ArrowUpIcon, ListIcon, PlusIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useMemo, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { EditButtons } from '@/common/grid/EditButtons';
import { useRowEditing } from '@/common/grid/rowEditing';
import type { RowAction } from '@/common/grid/RowMenu';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { Notice } from '@/common/components/Notice';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { Switch } from '@/common/ui/switch';
import { type MenuApi, useMenuChanges, useMenuNodes } from './hooks';
import { iconName, MENU_ICONS } from './icons';
import { MenuEntryPanel } from './MenuEntryPanel';
import { nameIn, namesEdit, namesLine, namesText, readNames } from './names';
import { blankRow, changesFor, type NewEntry, newEntryAt, placeBehind, wrongCode } from './new-entry';
import { TreeName } from './TreeName';
import { changeOf, childrenOf, dropped, idOf, keyOf, moved, parentOf, type Row, rowsOf, siblingsOf } from './tree';
import type { MenuNode } from './types';
import { useLevels } from './useLevels';

/** What was changed or added here is only of use to developers, so only their build has the column (`NEXT_PUBLIC_TRIAL`). */
const SHOWS_STATE = process.env.NEXT_PUBLIC_TRIAL === 'on';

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
  toProgram: { href: (code: string) => string; go: (code: string) => void };
};

/** The menu as a tree in one grid. Both administrators arrange theirs with it; only the calls differ. */
export function MenuEditor({ api, prefix, canWrite, canReset, viewer, panel, frame = (list) => list, toProgram }: Props) {
  const t = useTranslations('menuEditor');
  const common = useTranslations('common');
  const locale = useLocale();
  const errorText = useErrorText();
  const query = useMenuNodes(api);
  const { save, standard } = useMenuChanges(api);
  /** Its refusal belongs to the open row, which shows it. */
  const { save: saveRow } = useMenuChanges(api);
  const [search, setSearch] = useState('');
  /** Where the new entry goes. */
  const [entry, setEntry] = useState<NewEntry | null>(null);
  /** Whether the whole menu shall go back to standard. */
  const [asking, setAsking] = useState(false);
  const nodes = query.data?.data;
  const { role, sees } = viewer;
  const target = nodes?.find((node) => idOf(node) === panel.id);
  const levels = useLevels(nodes, target);
  const { open } = levels;
  const nameOf = (node: MenuNode) => nameIn(node, locale);
  const rows = useMemo(() => {
    if (!nodes || (role !== null && !sees)) return undefined;
    return { data: rowsOf(nodes, open, search, role === null || !sees ? null : ({ code }) => sees(code)), meta: null };
  }, [nodes, open, search, role, sees]);
  /** The entry that a search was given up for, once, so that the row of a link is there. */
  const [found, setFound] = useState('');
  if (panel.id !== found && (target || !panel.id)) {
    setFound(panel.id);
    if (target && search && !rows?.data.some(({ node }) => node === target)) setSearch('');
  }
  const busy = save.isPending || standard.isPending;
  const failure = save.error ?? standard.error;

  const change = (changes: ReturnType<typeof changeOf>[]) => { standard.reset(); save.mutate(changes); };
  /** Shows every row, so that nobody types in one that a search or a role leaves out. */
  const showAll = () => { save.reset(); standard.reset(); setSearch(''); viewer.onRole(null); };
  const editing = useRowEditing<Row>({
    scope: JSON.stringify([search, role, levels.key]),
    save: async ({ node }, typed, isNew) => {
      const all = nodes!;
      const parentCode = typed.parentCode ?? node.parentCode;
      const holder = all.find((other) => other.code === parentCode && other.kind === (node.kind === 'PROGRAM' ? 'GROUP' : 'AREA'));
      if (isNew) {
        const place = entry!.parentCode === parentCode ? entry! : { ...entry!, parentCode, after: null };
        await saveRow.mutateAsync(changesFor(all, place, { code: typed.code!, name: typed.name, names: readNames(typed.names!)!, ...(node.kind === 'AREA' && { icon: typed.icon }) }));
      } else {
        await saveRow.mutateAsync([changeOf(node, {
          ...(typed.name !== node.name && { name: typed.name }), ...(typed.names !== namesText(node.names) && { names: readNames(typed.names!)! }),
          ...(node.kind === 'AREA' && typed.icon !== iconName(node.code, node.icon) && { icon: typed.icon }),
          // In another level it stands last.
          ...(holder && parentCode !== node.parentCode && { parentCode, sortOrder: (childrenOf(all, keyOf(holder)).at(-1)?.sortOrder ?? 0) + 10 }),
        })]);
      }
      if (holder && parentCode !== node.parentCode) { levels.lead(holder); levels.add([keyOf(holder)]); }
      return keyOf({ kind: node.kind, code: isNew ? typed.code! : node.code });
    },
  });
  const add = (next: NewEntry) => {
    showAll();
    const area = nodes?.find(({ kind, code }) => kind === 'AREA' && code === next.parentCode);
    if (area) levels.add([keyOf(area)]);
    setEntry(next);
    editing.add(blankRow(next), (lines) => placeBehind(lines, nodes ?? [], next.after ?? area));
  };
  const edit = (node: MenuNode, column?: string) => {
    if (!rows?.data.some((row) => keyOf(row.node) === keyOf(node))) { showAll(); levels.lead(node); }
    editing.open(keyOf(node), column);
  };
  const undo = (node: MenuNode | null) => { save.reset(); standard.mutate(node, { onSuccess: () => { if (node?.own && panel.id === idOf(node)) panel.close(); } }); };

  const areas = childrenOf(nodes ?? [], null);
  const choicesOf = (level: MenuNode[]) => level.map((one) => ({ value: one.code, label: nameOf(one) }));
  const holderOf = (node: MenuNode) => { const holder = parentOf(nodes ?? [], node); return holder && nameOf(holder); };
  const put = (row: Row, fields: Partial<MenuNode>): Row => ({ ...row, node: { ...row.node, ...fields } });
  const columns: ListColumn<Row>[] = [
    {
      key: 'name', header: common('name'), minWidth: 210, cell: (row) => <TreeName row={row} muted={row.node.hidden} onFlip={levels.flip} />,
      edit: { value: ({ node }) => node.name, required: true, most: 100, put: (row, name) => put(row, { name }) },
    },
    { key: 'names', header: common('otherNames'), width: 190, cell: ({ node }) => namesLine(node.names), edit: namesEdit(({ node }) => node.names, (row, names) => put(row, { names })) },
    {
      key: 'parentCode', header: t('holder'), width: 160, cell: ({ node }) => holderOf(node),
      edit: {
        value: ({ node }) => node.parentCode ?? '', required: true, when: ({ node }) => node.kind !== 'AREA',
        tree: ({ node }) => (node.kind === 'GROUP' ? choicesOf(areas)
          : areas.map((area) => ({ value: area.code, label: nameOf(area), options: choicesOf(childrenOf(nodes ?? [], keyOf(area))) })).filter(({ options }) => options.length > 0)),
      },
    },
    {
      key: 'icon', header: t('icon'), width: 110, cell: ({ node }) => node.kind === 'AREA' && t(`icons.${iconName(node.code, node.icon)}`),
      edit: { value: ({ node }) => iconName(node.code, node.icon), required: true, when: ({ node }) => node.kind === 'AREA', options: () => Object.keys(MENU_ICONS).map((name) => ({ value: name, label: t(`icons.${name}`) })) },
    },
    {
      key: 'code', header: t('code'), width: 130, cell: ({ node }) => node.code,
      edit: { value: ({ node }) => node.code || prefix, required: true, most: 22, upperCase: true, when: (_, isNew) => isNew, check: (code, { node }) => wrongCode(nodes ?? [], node.kind, prefix, code) },
    },
    ...(SHOWS_STATE ? [{
      key: 'state', header: t('state'), width: 130,
      cell: ({ node }: Row) => (node.own ? <StatusLabel tone="info">{t('own')}</StatusLabel> : node.changed.length > 0 && <StatusLabel tone="warning">{t('changed')}</StatusLabel>),
    }] : []),
    {
      key: 'shown', header: t('shown'), width: 80,
      cell: ({ node }) => (
        <Switch size="sm" checked={!node.hidden} disabled={!canWrite || busy || editing.active || node.fixed} aria-label={t('showEntry', { name: nameOf(node) })} data-testid={`shown-${node.code}`}
          onCheckedChange={(shown) => change([changeOf(node, { hidden: !shown })])} />
      ),
    },
  ];
  const actions = useRecordActions<Row>(panel, {
    id: ({ node }) => idOf(node), name: ({ node }) => nameOf(node), canEdit: () => canWrite, editRow: ({ node }, column) => edit(node, column),
    more: ({ node }) => {
      const jump: RowAction[] = node.kind === 'PROGRAM'
        ? [{ key: 'program', label: t('toProgram'), icon: ListIcon, href: toProgram.href(node.code), run: () => toProgram.go(node.code) }] : [];
      if (!canWrite) return jump;
      const siblings = siblingsOf(nodes ?? [], node);
      const up = moved(siblings, node, -1);
      const down = moved(siblings, node, 1);
      const entries: RowAction[] = [
        ...(node.kind === 'PROGRAM' ? [] : [{ key: 'add-group', label: t('newGroup'), icon: PlusIcon, takesFocus: true as const, run: () => add(newEntryAt(nodes ?? [], node)) }]),
        ...(node.kind === 'AREA' ? [{ key: 'add-area', label: t('newArea'), icon: PlusIcon, takesFocus: true as const, run: () => add({ kind: 'AREA', parentCode: null, after: node }) }] : []),
        { key: 'up', label: t('up'), icon: ArrowUpIcon, disabled: up.length === 0, run: () => change(up) },
        { key: 'down', label: t('down'), icon: ArrowDownIcon, disabled: down.length === 0, run: () => change(down) },
        ...jump,
        ...(!node.own && node.changed.length > 0 ? [{ key: 'standard', label: t('standard'), icon: Undo2Icon, run: () => undo(node) }] : []),
        ...(node.own ? [{ key: 'delete', label: common('delete'), icon: Trash2Icon, confirm: { title: t('deleteTitle', { name: nameOf(node) }), text: t('deleteText') }, run: () => undo(node) }] : []),
      ];
      return entries.map((entry) => ({ ...entry, disabled: busy || entry.disabled }));
    },
  });

  const next = newEntryAt(nodes ?? [], rows?.data.find(({ node }) => keyOf(node) === editing.chosen)?.node);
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
        {canWrite && canReset && differs && <Button variant="outline" size="icon" data-testid="action-standard-all" disabled={busy || editing.active} aria-label={t('standardAll')} title={t('standardAll')} onClick={() => setAsking(true)}><Undo2Icon aria-hidden /></Button>}
        {canWrite && (
          <EditButtons editing={editing} rows={rows?.data} rowKey={({ node }) => keyOf(node)} actions={actions} deletes
            add={{ run: () => add(next), disabled: !nodes, name: t(into ? 'newGroup' : 'newArea'), hint: into && t('newGroupIn', { name: nameOf(into) }) }} />
        )}
      </SearchForm>
      {role !== null && <Notice tone="info">{t('viewerText')}</Notice>}
      {failure && <Notice tone="error">{errorText.message(failure)}</Notice>}
      {editing.isNew && <Notice tone="info">{t('codeText', { prefix })}</Notice>}
      <CargoListGrid columns={columns} query={{ ...query, data: rows }} rowKey={({ node }) => keyOf(node)} actions={actions} editing={canWrite ? editing : undefined}
        // Among the rows that a search or a role leaves out, nobody could see where it lands.
        onMove={canWrite && role === null && !search ? ({ node }, { node: to }, position) => { const changes = dropped(rows!.data, nodes!, node, to, position); if (!busy && changes.length) change(changes); } : undefined}
        toRow={target && keyOf(target)} empty={t(search ? 'noMatch' : 'nothingSeen', { q: search })} />
      <ConfirmDialog open={asking} title={t('standardAllTitle')} text={t('standardAllText')} action={t('standardAll')}
        onCancel={() => setAsking(false)} onConfirm={() => { undo(null); setAsking(false); }} />
    </>
  );
  return (
    <ListWithPanel panel={panel} record={<MenuEntryPanel panel={panel} api={api} onEdit={canWrite ? (node) => { panel.close(); edit(node); } : undefined} />}>
      {frame(list)}
    </ListWithPanel>
  );
}
