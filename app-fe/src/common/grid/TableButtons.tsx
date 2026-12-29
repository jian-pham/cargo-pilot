'use client';
import { CheckIcon, PlusIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { useReportUnsaved } from '@/common/navigation/unsaved';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import type { TableEditing } from './tableEditing';

type Props<T> = {
  table: TableEditing<T>;
  /** Where "New" does more than putting an empty row on top. `name` when "New" alone does not say what, and `hint` where it goes. */
  add?: { run: () => void; name?: string; hint?: string; disabled?: boolean };
  /** For a table whose records can be deleted (`canDelete` of the table): its rows. "Delete" then marks the one that the user is on, as in the menu of the row. */
  rows?: T[];
};
/** A press leaves the keyboard in the open cell, so that Save takes along what stands in it. */
const keepFocus = { onMouseDown: (e: React.MouseEvent) => e.preventDefault() };

/** The buttons of a table whose cells are edited and saved together (ADR 0030). They stand in the line of the search box, never in the grid. */
export function TableButtons<T>({ table, add, rows }: Props<T>) {
  const t = useTranslations('common');
  const [asking, setAsking] = useState(false);
  const { count, sending, typing, commit, discard, chosen, asked, answer, answered } = table;
  const canSave = !sending && (count > 0 || typing);
  const run = add ? add.run : table.add;
  const canAdd = run && !sending && !add?.disabled;
  const row = chosen === null ? undefined : rows?.find((one) => table.rowKey(one) === chosen);
  const state = chosen === null ? undefined : table.stateOf(chosen);
  const canDelete = row !== undefined && !sending && (state === 'added' || (state !== 'deleted' && table.canDelete?.(row) === true));
  useShortcuts({ ...(canAdd && { 'list.new': run }), ...(canSave && { 'form.save': commit }) });
  useReportUnsaved(count > 0);
  return (
    <div className="flex flex-wrap gap-2" data-testid="table-buttons">
      {run && <Button data-testid="action-new" title={add?.hint} disabled={!canAdd} onClick={run}><PlusIcon aria-hidden />{add?.name ?? t('new')}</Button>}
      {table.canDelete && <Button variant="outline" data-testid="action-list-delete" disabled={!canDelete} onClick={() => table.remove(row!)}><Trash2Icon aria-hidden />{t('delete')}</Button>}
      <Button variant="outline" data-testid="action-table-discard" disabled={sending || count === 0} onClick={() => setAsking(true)}><Undo2Icon aria-hidden />{t('discardAll')}</Button>
      {/* Wide enough for the number, so that the buttons beside it stay where they are. */}
      <Button className="min-w-30 tabular-nums" data-testid="action-table-save" disabled={!canSave} {...keepFocus} onClick={commit}><CheckIcon aria-hidden />{count ? t('saveCount', { count }) : t('save')}</Button>
      <ConfirmDialog open={asking} title={t('discardTitle')} text={t('discardText', { count })} action={t('discardAll')}
        onCancel={() => setAsking(false)} onConfirm={() => { discard(); setAsking(false); }} />
      {asked && <ConfirmDialog {...asked} onCancel={() => answer(false)} onConfirm={() => answer(true)} onClosed={answered} />}
    </div>
  );
}
