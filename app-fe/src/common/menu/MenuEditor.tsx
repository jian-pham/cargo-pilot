'use client';
import { cn } from 'cn';
import { ArrowDownIcon, ArrowUpIcon, ChevronRightIcon, EllipsisIcon, PencilIcon, PlusIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { Notice } from '@/common/components/Notice';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { Button } from '@/common/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/common/ui/dropdown-menu';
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
  /** `all` is the whole menu. */
  const [asking, setAsking] = useState<MenuNode | 'all' | null>(null);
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
  if (canWrite) {
    columns.push({
      key: 'actions', header: '', width: 56,
      cell: ({ node }) => {
        const siblings = siblingsOf(nodes ?? [], node);
        const up = moved(siblings, node, -1);
        const down = moved(siblings, node, 1);
        return (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" disabled={busy} aria-label={t('actionsOf', { name: nameOf(node) })} data-testid={`actions-${node.code}`} />}>
              <EllipsisIcon aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem data-testid="action-edit" onClick={() => setEditing({ node })}><PencilIcon aria-hidden />{t('edit')}</DropdownMenuItem>
              {node.kind === 'AREA' && <DropdownMenuItem data-testid="action-add-group" onClick={() => setEditing({ kind: 'GROUP', parentCode: node.code })}><PlusIcon aria-hidden />{t('newGroup')}</DropdownMenuItem>}
              <DropdownMenuItem data-testid="action-up" disabled={up.length === 0} onClick={() => change(up)}><ArrowUpIcon aria-hidden />{t('up')}</DropdownMenuItem>
              <DropdownMenuItem data-testid="action-down" disabled={down.length === 0} onClick={() => change(down)}><ArrowDownIcon aria-hidden />{t('down')}</DropdownMenuItem>
              {(node.own || node.changed.length > 0) && <DropdownMenuSeparator />}
              {node.own
                ? <DropdownMenuItem variant="destructive" data-testid="action-delete" onClick={() => setAsking(node)}><Trash2Icon aria-hidden />{t('delete')}</DropdownMenuItem>
                : node.changed.length > 0 && <DropdownMenuItem data-testid="action-standard" onClick={() => undo(node)}><Undo2Icon aria-hidden />{t('standard')}</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    });
  }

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
        {canWrite && canReset && differs && <Button variant="outline" data-testid="action-standard-all" disabled={busy} onClick={() => setAsking('all')}><Undo2Icon aria-hidden />{t('standardAll')}</Button>}
        {canWrite && <Button data-testid="action-add-area" onClick={() => setEditing({ kind: 'AREA', parentCode: null })}><PlusIcon aria-hidden />{t('newArea')}</Button>}
      </SearchForm>
      {role !== null && <Notice tone="info">{t('viewerText')}</Notice>}
      {failure && <Notice tone="error">{errorText.message(failure)}</Notice>}
      <CargoListGrid columns={columns} query={{ ...query, data: rows }} rowKey={({ node }) => keyOf(node)} empty={t(search ? 'noMatch' : 'nothingSeen', { q: search })} />
      {editing && nodes && (
        <MenuEntryDialog editing={editing} nodes={nodes} prefix={prefix} api={api} lastIn={lastIn} onClose={() => setEditing(null)}
          onSaved={(parent) => { if (parent) setOpen((now) => new Set(now).add(parent)); }} />
      )}
      <ConfirmDialog open={asking !== null} title={t(asking === 'all' ? 'standardAllTitle' : 'deleteTitle', { name: asking && asking !== 'all' ? nameOf(asking) : '' })}
        text={t(asking === 'all' ? 'standardAllText' : 'deleteText')} action={t(asking === 'all' ? 'standardAll' : 'delete')} onCancel={() => setAsking(null)}
        onConfirm={() => { if (asking) undo(asking === 'all' ? null : asking); setAsking(null); }} />
    </div>
  );
}
