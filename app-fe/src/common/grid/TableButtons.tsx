'use client';
import { CheckIcon, PlusIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { useReportUnsaved } from '@/common/navigation/unsaved';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import type { TableEditing } from './tableEditing';

type Removal = { title: string; text: string; run: () => void };
type Props<T> = {
  table: TableEditing<T>;
  /** Where "New" does more than putting an empty row on top. `name` when "New" alone does not say what, and `hint` where it goes. */
  add?: { run: () => void; name?: string; hint?: string; disabled?: boolean };
  /** For a table whose records can be deleted, each at once and after a question: its rows, and the question, or nothing where this record cannot be. */
  remove?: { rows: T[] | undefined; of: (row: T) => Removal | undefined };
};
/** A press leaves the keyboard in the open cell, so that Save takes along what stands in it. */
const keepFocus = { onMouseDown: (e: React.MouseEvent) => e.preventDefault() };

/** The buttons of a table whose cells are edited and saved together (ADR 0030). They stand in the line of the search box, never in the grid. */
export function TableButtons<T>({ table, add, remove }: Props<T>) {
  const t = useTranslations('common');
  const [asking, setAsking] = useState(false);
  const [removal, setRemoval] = useState<Removal & { open: boolean } | null>(null);
  const { count, sending, typing, commit, discard, chosen, asked, answer } = table;
  const canSave = !sending && (count > 0 || typing);
  const run = add ? add.run : table.add;
  const canAdd = run && !sending && !add?.disabled;
  // A new row is only taken back. Deleting is a call of its own, so it waits until nothing else does.
  const isNew = chosen !== null && table.stateOf(chosen) === 'added';
  const row = chosen === null || isNew ? undefined : remove?.rows?.find((one) => table.rowKey(one) === chosen);
  const wanted = row && remove?.of(row);
  useShortcuts({ ...(canAdd && { 'list.new': run }), ...(canSave && { 'form.save': commit }) });
  useReportUnsaved(count > 0);
  return (
    <div className="flex gap-2" data-testid="table-buttons">
      {run && <Button data-testid="action-new" title={add?.hint} disabled={!canAdd} onClick={run}><PlusIcon aria-hidden />{add?.name ?? t('new')}</Button>}
      {remove && (
        <Button variant="outline" data-testid="action-list-delete" title={wanted && count > 0 ? t('saveFirst') : undefined} disabled={sending || !(isNew || (wanted && count === 0))}
          onClick={() => { if (isNew) table.undo(chosen); else setRemoval({ ...wanted!, open: true }); }}><Trash2Icon aria-hidden />{t('delete')}</Button>
      )}
      <Button variant="outline" data-testid="action-table-discard" disabled={sending || count === 0} onClick={() => setAsking(true)}><Undo2Icon aria-hidden />{t('discardAll')}</Button>
      {/* Wide enough for the number, so that the buttons beside it stay where they are. */}
      <Button className="min-w-30 tabular-nums" data-testid="action-table-save" disabled={!canSave} {...keepFocus} onClick={commit}><CheckIcon aria-hidden />{count ? t('saveCount', { count }) : t('save')}</Button>
      <ConfirmDialog open={asking} title={t('discardTitle')} text={t('discardText', { count })} action={t('discardAll')}
        onCancel={() => setAsking(false)} onConfirm={() => { discard(); setAsking(false); }} />
      {removal && (
        <ConfirmDialog open={removal.open} title={removal.title} text={removal.text} action={t('delete')}
          onCancel={() => setRemoval({ ...removal, open: false })} onConfirm={() => { removal.run(); setRemoval({ ...removal, open: false }); }} />
      )}
      {asked && <ConfirmDialog open={asked.open} title={asked.title} text={asked.text} action={asked.action} onCancel={() => answer(false)} onConfirm={() => answer(true)} />}
    </div>
  );
}
