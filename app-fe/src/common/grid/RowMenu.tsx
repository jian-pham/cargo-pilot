'use client';
import { EllipsisIcon, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { isPlainClick } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/common/ui/dropdown-menu';

export type RowAction = {
  /** Also names it for tests: `action-row-{key}`. */
  key: string;
  label: string;
  icon: LucideIcon;
  run: () => void;
  /** Where it leads, when it has an address, so that the browser can open that in another tab. */
  href?: string;
  /** Asked before it runs, for what cannot be undone. The entry is then red, and stands last. */
  confirm?: { title: string; text: string };
};
/** What can be done with the record of a row. An entry that this user may not use, or that makes no sense for this record, is left out. */
export type RowActions<T> = {
  /** The record in the words of the user, such as its code. */
  name: (row: T) => string;
  of: (row: T) => RowAction[];
  /** Whether the record is open beside the list: its row is then marked. */
  isOpen?: (row: T) => boolean;
};

/** The button at the start of a row: a menu, or the thing itself where there is only one to do. */
export function RowMenu<T>({ row, actions, onAsk }: { row: T; actions: RowActions<T>; onAsk: (action: RowAction) => void }) {
  const t = useTranslations('common');
  const all = actions.of(row).toSorted((a, b) => Number(!!a.confirm) - Number(!!b.confirm));
  if (all.length === 0) return null;
  const only = all.length === 1 && !all[0]!.confirm ? all[0]! : null;
  if (only) {
    const Icon = only.icon;
    const look = { variant: 'ghost', size: 'icon-xs', 'aria-label': t('actionOf', { action: only.label, name: actions.name(row) }), 'aria-current': actions.isOpen?.(row) || undefined } as const;
    if (only.href === undefined) return <Button {...look} data-testid="row-actions" onClick={only.run}><Icon aria-hidden /></Button>;
    return (
      <Button {...look} data-testid="row-actions" nativeButton={false} render={<a href={only.href} />} onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); only.run(); } }}>
        <Icon aria-hidden />
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={(
        <Button variant="ghost" size="icon-xs" aria-label={t('actionsOf', { name: actions.name(row) })} aria-current={actions.isOpen?.(row) || undefined} data-testid="row-actions" />
      )}><EllipsisIcon aria-hidden /></DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto">
        {all.map((action) => {
          const { key, label, icon: Icon, href, confirm, run } = action;
          return (
            <DropdownMenuItem key={key} data-testid={`action-row-${key}`} variant={confirm ? 'destructive' : 'default'} render={href === undefined ? undefined : <a href={href} />}
              onClick={(e) => {
                if (href !== undefined && !isPlainClick(e)) return;
                e.preventDefault();
                if (confirm) onAsk(action); else run();
              }}>
              <Icon aria-hidden />{label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
