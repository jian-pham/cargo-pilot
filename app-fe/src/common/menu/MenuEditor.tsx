'use client';
import { cn } from 'cn';
import { ArrowDownIcon, ArrowUpIcon, ChevronRightIcon, ListIcon, PlusIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useMemo, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowAction, RowActions } from '@/common/grid/RowMenu';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { Notice } from '@/common/components/Notice';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { Switch } from '@/common/ui/switch';
import { type MenuApi, useMenuChanges, useMenuNodes } from './hooks';
import { iconName, MENU_ICONS } from './icons';
import { MenuEntryPanel } from './MenuEntryPanel';
import { nameIn } from './names';
import { changesFor, NEW_ROW, type NewEntry, newEntryAt, withNewRow, wrongCode } from './new-entry';
import { changeOf, dropped, idOf, indexOf, keyOf, moved, parentOf, type Row, rowsOf, siblingsOf } from './tree';
import type { MenuNode } from './types';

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
  const fieldErrors = useTranslations('fieldErrors');
  const locale = useLocale();
  const errorText = useErrorText();
  const query = useMenuNodes(api);
  const { save, standard } = useMenuChanges(api);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [chosen, setChosen] = useState<string | null>(null);
  /** The new entry with what was typed so far. */
  const [adding, setAdding] = useState<{ entry: NewEntry; code: string; name: string; wrong: { code?: string; name?: string } } | null>(null);
  /** Whether the whole menu shall go back to standard. */
  const [asking, setAsking] = useState(false);
  const nodes = query.data?.data;
  const { role, sees } = viewer;
  const target = nodes?.find((node) => idOf(node) === panel.id);
  /** The entry whose levels were opened. They are opened once, so that they can be closed again. */
  const [led, setLed] = useState('');
  const nameOf = (node: MenuNode) => nameIn(node, locale);
  const entry = adding?.entry;
  const rows = useMemo(() => {
    if (!nodes || (role !== null && !sees)) return undefined;
    const lines = rowsOf(nodes, open, search, role === null || !sees ? null : ({ code }) => sees(code));
    return { data: entry ? withNewRow(lines, nodes, entry) : lines, meta: null };
  }, [nodes, open, search, role, sees, entry]);
  if (panel.id !== led && (target || !panel.id)) {
    setLed(panel.id);
    if (target && !rows?.data.some(({ node }) => node === target)) {
      const above: string[] = [];
      for (let level = parentOf(nodes!, target); level; level = parentOf(nodes!, level)) above.push(keyOf(level));
      setSearch('');
      setOpen((now) => new Set([...now, ...above]));
    }
  }
  const busy = save.isPending || standard.isPending;
  const failure = save.error ?? standard.error;

  const flip = (node: MenuNode) => setOpen((now) => { const next = new Set(now); if (!next.delete(keyOf(node))) next.add(keyOf(node)); return next; });
  const change = (changes: ReturnType<typeof changeOf>[]) => { standard.reset(); save.mutate(changes); };
  const add = (next: NewEntry) => {
    save.reset();
    // It is typed among the rows it will stand with, so all of them are shown.
    setSearch('');
    viewer.onRole(null);
    if (next.kind === 'GROUP') setOpen((now) => new Set(now).add(`AREA:${next.parentCode}`));
    setAdding({ entry: next, code: prefix, name: '', wrong: {} });
  };
  const saveNew = () => {
    if (!adding || !nodes || busy) return;
    const typed = { code: adding.code.trim(), name: adding.name.trim() };
    const wrong = { code: wrongCode(nodes, adding.entry, prefix, typed.code), name: typed.name ? undefined : 'NotBlank' };
    setAdding({ ...adding, wrong });
    if (wrong.code || wrong.name) return;
    standard.reset();
    save.mutate(changesFor(nodes, adding.entry, typed), { onSuccess: () => setAdding(null) });
  };
  const undo = (node: MenuNode | null) => { save.reset(); standard.mutate(node, { onSuccess: () => { if (node?.own && panel.id === idOf(node)) panel.close(); } }); };

  const box = (field: 'code' | 'name', most: number) => adding && (
    <Input className="h-7" autoFocus={field === 'name'} aria-label={field === 'code' ? t('code') : common('mainName')} aria-invalid={adding.wrong[field] !== undefined} data-testid={`new-${field}`}
      maxLength={most} autoComplete="off" value={adding[field]}
      onChange={({ target }) => setAdding({ ...adding, [field]: field === 'code' ? target.value.toUpperCase() : target.value })}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) saveNew(); if (e.key === 'Escape') setAdding(null); }} />
  );
  const columns: ListColumn<Row>[] = [
    { key: 'index', header: common('index'), width: 80, cell: ({ node, isNew }) => (isNew ? null : indexOf(siblingsOf(nodes ?? [], node), node)) },
    {
      key: 'name', header: common('name'), minWidth: 240,
      cell: ({ node, depth, children, open: shown, isNew }) => {
        if (isNew) return (
          <span className={cn('flex h-full items-center', depth === 1 ? 'pl-13' : 'pl-7')}>{box('name', 100)}
            <Button className="ml-1" size="xs" data-testid="action-save-new" disabled={busy} onClick={saveNew}>{common('save')}</Button>
            <Button variant="ghost" size="xs" data-testid="action-cancel-new" onClick={() => setAdding(null)}>{common('cancel')}</Button>
          </span>
        );
        const Icon = node.kind === 'AREA' ? MENU_ICONS[iconName(node.code, node.icon)] : null;
        return (
          <span className={cn('flex items-center gap-1', depth === 1 && 'pl-6', depth === 2 && 'pl-12')}>
            {children > 0
              ? (
                <Button variant="ghost" size="icon-xs" aria-expanded={shown} aria-label={t(shown ? 'fold' : 'unfold', { name: nameOf(node) })} data-testid={`fold-${node.code}`} onClick={() => flip(node)}>
                  <ChevronRightIcon aria-hidden className={shown ? 'rotate-90' : undefined} />
                </Button>
              ) : <span className="w-6 shrink-0" />}
            {Icon && <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
            <span className={cn('truncate', node.kind !== 'PROGRAM' && 'font-medium', node.hidden && 'text-muted-foreground')}>{nameOf(node)}</span>
          </span>
        );
      },
    },
    { key: 'code', header: t('code'), width: 150, cell: ({ node, isNew }) => (isNew ? box('code', 22) : node.code) },
    ...(SHOWS_STATE ? [{
      key: 'state', header: t('state'), width: 130,
      cell: ({ node }: Row) => (node.own ? <StatusLabel tone="info">{t('own')}</StatusLabel> : node.changed.length > 0 && <StatusLabel tone="warning">{t('changed')}</StatusLabel>),
    }] : []),
    {
      key: 'shown', header: t('shown'), width: 90,
      cell: ({ node, isNew }) => (isNew ? null : (
        <Switch size="sm" checked={!node.hidden} disabled={!canWrite || busy || node.fixed} aria-label={t('showEntry', { name: nameOf(node) })} data-testid={`shown-${node.code}`}
          onCheckedChange={(shown) => change([changeOf(node, { hidden: !shown })])} />
      )),
    },
  ];
  const record = useRecordActions<Row>(panel, {
    id: ({ node }) => idOf(node), name: ({ node }) => nameOf(node), canEdit: () => canWrite,
    more: ({ node }) => {
      const jump: RowAction[] = node.kind === 'PROGRAM'
        ? [{ key: 'program', label: t('toProgram'), icon: ListIcon, href: toProgram.href(node.code), run: () => toProgram.go(node.code) }] : [];
      if (!canWrite) return jump;
      const siblings = siblingsOf(nodes ?? [], node);
      const up = moved(siblings, node, -1);
      const down = moved(siblings, node, 1);
      const entries: RowAction[] = [
        ...(node.kind === 'PROGRAM' ? [] : [{ key: 'add-group', label: t('newGroup'), icon: PlusIcon, run: () => add(newEntryAt(nodes ?? [], node)) }]),
        ...(node.kind === 'AREA' ? [{ key: 'add-area', label: t('newArea'), icon: PlusIcon, run: () => add({ kind: 'AREA', parentCode: null, after: node }) }] : []),
        { key: 'up', label: t('up'), icon: ArrowUpIcon, disabled: up.length === 0, run: () => change(up) },
        { key: 'down', label: t('down'), icon: ArrowDownIcon, disabled: down.length === 0, run: () => change(down) },
        ...jump,
        ...(!node.own && node.changed.length > 0 ? [{ key: 'standard', label: t('standard'), icon: Undo2Icon, run: () => undo(node) }] : []),
        ...(node.own ? [{ key: 'delete', label: t('delete'), icon: Trash2Icon, confirm: { title: t('deleteTitle', { name: nameOf(node) }), text: t('deleteText') }, run: () => undo(node) }] : []),
      ];
      return entries.map((entry) => ({ ...entry, disabled: busy || entry.disabled }));
    },
  });
  const actions: RowActions<Row> = { ...record, of: (row) => (row.isNew ? [] : record.of(row)) };

  const next = newEntryAt(nodes ?? [], rows?.data.find(({ node }) => keyOf(node) === chosen)?.node);
  const into = nodes?.find(({ kind, code }) => kind === 'AREA' && code === next.parentCode);
  const wrong = [...new Set([adding?.wrong.code, adding?.wrong.name])].filter((key) => key !== undefined);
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
        {canWrite && canReset && differs && <Button variant="outline" data-testid="action-standard-all" disabled={busy} onClick={() => setAsking(true)}><Undo2Icon aria-hidden />{t('standardAll')}</Button>}
        {canWrite && (
          <Button data-testid="action-add" disabled={!nodes || adding !== null} onClick={() => add(next)}>
            <PlusIcon aria-hidden />{into ? t('newGroupIn', { name: nameOf(into) }) : t('newArea')}
          </Button>
        )}
      </SearchForm>
      {role !== null && <Notice tone="info">{t('viewerText')}</Notice>}
      {failure && <Notice tone="error">{errorText.message(failure)}</Notice>}
      {adding && <Notice tone={wrong.length ? 'error' : 'info'}>{[...wrong.map((key) => fieldErrors(key)), t('codeText', { prefix })].join(' ')}</Notice>}
      <CargoListGrid columns={columns} query={{ ...query, data: rows }} rowKey={({ node, isNew }) => (isNew ? NEW_ROW : keyOf(node))} onChosen={setChosen} actions={actions}
        // Among the rows that a search or a role leaves out, nobody could see where it lands.
        onMove={canWrite && !adding && role === null && !search ? ({ node }, { node: to }, position) => { const changes = dropped(rows!.data, nodes!, node, to, position); if (!busy && changes.length) change(changes); } : undefined}
        toRow={adding ? NEW_ROW : target && keyOf(target)} empty={t(search ? 'noMatch' : 'nothingSeen', { q: search })} />
      <ConfirmDialog open={asking} title={t('standardAllTitle')} text={t('standardAllText')} action={t('standardAll')}
        onCancel={() => setAsking(false)} onConfirm={() => { undo(null); setAsking(false); }} />
    </>
  );
  return (
    <ListWithPanel panel={panel} record={<MenuEntryPanel panel={panel} api={api} canWrite={canWrite} onSaved={(parent) => { if (parent) setOpen((now) => new Set(now).add(parent)); }} />}>
      {frame(list)}
    </ListWithPanel>
  );
}
