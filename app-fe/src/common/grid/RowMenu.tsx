'use client';
import { EllipsisIcon, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { isPlainClick } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/common/ui/dropdown-menu';

export type RowAction = {
  /** Also names it for tests: `action-row-{key}`. */
  key: string;
  label: string;
  icon: LucideIcon;
  /** `column` is where the keyboard shall go, for an entry that opens the row. */
  run: (column?: string) => void;
  /** Where it leads, when it has an address, so that the browser can open that in another tab. */
  href?: string;
  /** Asked before it runs, for what cannot be undone. The entry is then red, and stands last. */
  confirm?: { title: string; text: string };
  /** Shown in grey: it makes sense here, but not now. */
  disabled?: boolean;
  /** It puts the keyboard somewhere itself, such as in the row. Otherwise it goes back to the button. */
  takesFocus?: true;
};
/** What can be done with the record of a row. An entry that this user may not use, or that makes no sense for this record, is left out. */
export type RowActions<T> = {
  /** The record in the words of the user, such as its code. */
  name: (row: T) => string;
  of: (row: T) => RowAction[];
  /** Whether the record is open beside the list: its row is then marked. */
  isOpen?: (row: T) => boolean;
};

/** The menu at the end of a row. Its button fills the cell, so a click anywhere in the cell opens it, also where there is only one entry. */
export function RowMenu<T>({ row, actions, onAsk, onOpenChange }: { row: T; actions: RowActions<T>; onAsk: (action: RowAction) => void;
  /** Also told when an open menu goes with its row. */
  onOpenChange: (open: boolean) => void }) {
  const t = useTranslations('common');
  const taken = useRef(false);
  const gone = useRef<(() => void) | null>(null);
  useEffect(() => () => gone.current?.(), []);
  const all = actions.of(row).toSorted((a, b) => Number(!!a.confirm) - Number(!!b.confirm));
  if (all.length === 0) return null;
  return (
    <DropdownMenu onOpenChange={(open) => {
      if (open) taken.current = false;
      gone.current = open ? () => onOpenChange(false) : null;
      onOpenChange(open);
    }}>
      <DropdownMenuTrigger render={(
        <Button variant="ghost" className="absolute inset-0 size-full rounded-none focus-visible:ring-inset" aria-label={t('actionsOf', { name: actions.name(row) })} aria-current={actions.isOpen?.(row) || undefined} data-testid="row-actions" />
      )}><EllipsisIcon aria-hidden /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto" finalFocus={() => !taken.current}>
        {all.map((action) => {
          const { key, label, icon: Icon, href, confirm, disabled, run } = action;
          return (
            <DropdownMenuItem key={key} data-testid={`action-row-${key}`} disabled={disabled} variant={confirm ? 'destructive' : 'default'} render={href === undefined ? undefined : <a href={href} />}
              onClick={(e) => {
                if (href !== undefined && !isPlainClick(e)) return;
                e.preventDefault();
                taken.current = action.takesFocus === true;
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
