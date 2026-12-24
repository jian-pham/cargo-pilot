'use client';
import { cn } from 'cn';
import { ArrowDownIcon, ArrowUpIcon, ChevronRightIcon, PencilIcon, PlusIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowAction, RowActions } from '@/common/grid/RowMenu';
import { Notice } from '@/common/components/Notice';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { Button } from '@/common/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { Switch } from '@/common/ui/switch';
import { type MenuApi, useMenuChanges, useMenuNodes } from './hooks';
import { iconName, MENU_ICONS } from './icons';
import { type Editing, MenuEntryDialog } from './MenuEntryDialog';
import { changeOf, childrenOf, keyOf, moved, type Row, rowsOf, siblingsOf } from './tree';
import type { MenuNode } from './types';

type Props = {
  api: MenuApi;
  /** The own codes of this administrator start with it: `S_` in the standard, `X_` in a company. */
  prefix: string;
  canWrite: boolean;
  /** The standard has no call to undo everything at once. */
  canReset: boolean;
  /** Shows the menu as somebody with this role sees it. `sees` is null while its rights are on their way. */
  viewer: { roles: { value: string; label: string }[]; role: string | null; onRole: (role: string | null) => void; sees: ((program: string) => boolean) | null };
};

/** The menu as a tree in one grid. Both administrators arrange theirs with it; only the calls differ. */
export function MenuEditor({ api, prefix, canWrite, canReset, viewer }: Props) {
  const t = useTranslations('menuEditor');
  const vi = useLocale() === 'vi';
  const errorText = useErrorText();
  const query = useMenuNodes(api);
  const { save, standard } = useMenuChanges(api);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [editing, setEditing] = useState<Editing | null>(null);
  /** Whether the whole menu shall go back to standard. */
  const [asking, setAsking] = useState(false);
  const nodes = query.data?.data;
  const { role, sees } = viewer;
  const nameOf = (node: MenuNode) => (vi ? node.nameVi : node.nameEn);
  const rows = useMemo(
    () => (nodes && (role === null || sees) ? { data: rowsOf(nodes, open, search, role === null || !sees ? null : ({ code }) => sees(code)), meta: null } : undefined),
    [nodes, open, search, role, sees],
  );
  const busy = save.isPending || standard.isPending;
  const failure = save.error ?? standard.error;

  const flip = (node: MenuNode) => setOpen((now) => { const next = new Set(now); if (!next.delete(keyOf(node))) next.add(keyOf(node)); return next; });
  const change = (changes: ReturnType<typeof changeOf>[]) => { standard.reset(); save.mutate(changes); };
  const undo = (node: MenuNode | null) => { save.reset(); standard.mutate(node); };

  const columns: ListColumn<Row>[] = [
    {
      key: 'name', header: t('entry'),
      cell: ({ node, depth, children, open: shown }) => {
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
    { key: 'code', header: t('code'), width: 150, cell: ({ node }) => node.code },
    { key: 'other', header: t(vi ? 'nameEn' : 'nameVi'), cell: ({ node }) => (vi ? node.nameEn : node.nameVi) },
    {
      key: 'shown', header: t('shown'), width: 90,
      cell: ({ node }) => (
        <Switch size="sm" checked={!node.hidden} disabled={!canWrite || busy || node.fixed} aria-label={t('showEntry', { name: nameOf(node) })} data-testid={`shown-${node.code}`}
          onCheckedChange={(shown) => change([changeOf(node, { hidden: !shown })])} />
      ),
    },
    {
      key: 'state', header: t('state'), width: 150,
      cell: ({ node }) => (node.own ? <StatusLabel tone="info">{t('own')}</StatusLabel> : node.changed.length > 0 && <StatusLabel tone="warning">{t('changed')}</StatusLabel>),
    },
  ];
  const actions: RowActions<Row> = {
    name: ({ node }) => nameOf(node),
    of: ({ node }) => {
      const siblings = siblingsOf(nodes ?? [], node);
      const up = moved(siblings, node, -1);
      const down = moved(siblings, node, 1);
      const entries: RowAction[] = [
        { key: 'edit', label: t('edit'), icon: PencilIcon, run: () => setEditing({ node }) },
        ...(node.kind === 'AREA' ? [{ key: 'add-group', label: t('newGroup'), icon: PlusIcon, run: () => setEditing({ kind: 'GROUP' as const, parentCode: node.code }) }] : []),
        { key: 'up', label: t('up'), icon: ArrowUpIcon, disabled: up.length === 0, run: () => change(up) },
        { key: 'down', label: t('down'), icon: ArrowDownIcon, disabled: down.length === 0, run: () => change(down) },
        ...(!node.own && node.changed.length > 0 ? [{ key: 'standard', label: t('standard'), icon: Undo2Icon, run: () => undo(node) }] : []),
        ...(node.own ? [{ key: 'delete', label: t('delete'), icon: Trash2Icon, confirm: { title: t('deleteTitle', { name: nameOf(node) }), text: t('deleteText') }, run: () => undo(node) }] : []),
      ];
      return entries.map((entry) => ({ ...entry, disabled: busy || entry.disabled }));
    },
  };

  const everybody = { value: null, label: t('everything') };
  const differs = nodes?.some((node) => node.own || node.changed.length > 0) ?? false;
  /** At the end of its new level. */
  const lastIn = (parent: string | null) => (childrenOf(nodes ?? [], parent).at(-1)?.sortOrder ?? 0) + 10;
  return (
    <div className="grid gap-4">
      <SearchForm q={search} onSearch={setSearch}>
        <Select items={[everybody, ...viewer.roles]} value={role} onValueChange={viewer.onRole}>
          <SelectTrigger data-testid="viewer" aria-label={t('viewer')} className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {[everybody, ...viewer.roles].map(({ value, label }) => <SelectItem key={value ?? ''} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        {canWrite && canReset && differs && <Button variant="outline" data-testid="action-standard-all" disabled={busy} onClick={() => setAsking(true)}><Undo2Icon aria-hidden />{t('standardAll')}</Button>}
        {canWrite && <Button data-testid="action-add-area" onClick={() => setEditing({ kind: 'AREA', parentCode: null })}><PlusIcon aria-hidden />{t('newArea')}</Button>}
      </SearchForm>
      {role !== null && <Notice tone="info">{t('viewerText')}</Notice>}
      {failure && <Notice tone="error">{errorText.message(failure)}</Notice>}
      <CargoListGrid columns={columns} query={{ ...query, data: rows }} rowKey={({ node }) => keyOf(node)} actions={canWrite ? actions : undefined} empty={t(search ? 'noMatch' : 'nothingSeen', { q: search })} />
      {editing && nodes && (
        <MenuEntryDialog editing={editing} nodes={nodes} prefix={prefix} api={api} lastIn={lastIn} onClose={() => setEditing(null)}
          onSaved={(parent) => { if (parent) setOpen((now) => new Set(now).add(parent)); }} />
      )}
      <ConfirmDialog open={asking} title={t('standardAllTitle')} text={t('standardAllText')} action={t('standardAll')}
        onCancel={() => setAsking(false)} onConfirm={() => { undo(null); setAsking(false); }} />
    </div>
  );
}
