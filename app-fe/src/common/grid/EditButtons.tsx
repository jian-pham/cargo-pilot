'use client';
import { CheckIcon, PencilIcon, PlusIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { cn } from 'cn';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { useReportUnsaved } from '@/common/navigation/unsaved';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import type { RowEditing } from './rowEditing';

type Removal = { title: string; text: string; run: () => void };
type Question = Removal & { action?: string };
type Props<T> = {
  editing: RowEditing<T>;
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  /** Leave it out where nothing can be added. `name` when "New" alone does not say what, and `hint` where it goes. */
  add?: { run: () => void; name?: string; hint?: string; disabled?: boolean };
  /** For a list whose records can be deleted: the question and what follows it, or nothing where this record cannot be. */
  remove?: (row: T) => Removal | undefined;
};
/** A press leaves the keyboard in the editor of the row, so nothing is saved or given up before the button is asked. */
const keepFocus = { onMouseDown: (e: React.MouseEvent) => e.preventDefault() };

/**
 * The buttons of a list whose records are changed in their row (ADR 0026). They stand in the line of the search box, never in the grid.
 * While a row is open, Cancel and Save take the place of the others, in the same room, so the line does not move.
 * Where the table is saved as a whole (ADR 0030), Save always sends every change, and stands there also while no row is open.
 */
export function EditButtons<T>({ editing, rows, rowKey, add, remove }: Props<T>) {
  const t = useTranslations('common');
  const [asked, setAsked] = useState<Question | null>(null);
  const [asking, setAsking] = useState(false);
  const { active, chosen, finish, canEdit, table } = editing;
  const saving = editing.saving || table?.sending === true;
  const waiting = table !== undefined && table.count > 0 && !saving;
  const row = chosen === null ? undefined : (rows && table ? table.merge(rows) : rows)?.find((one) => rowKey(one) === chosen);
  const mayEdit = row !== undefined && (canEdit?.(row) ?? true);
  const removal = row && remove?.(row);
  const canAdd = add && !active && !saving && !add.disabled;
  useShortcuts({ ...(canAdd && { 'list.new': add.run }), ...(waiting && !active && { 'form.save': table.commit }) });
  useReportUnsaved(table !== undefined && table.count > 0);
  const discard = { title: t('discardTitle'), text: t('discardText', { count: table?.count ?? 0 }), action: t('discardAll'), run: () => table!.discard() };
  return (
    <div className="grid justify-items-end" data-testid="edit-buttons">
      <div className={cn('col-start-1 row-start-1 flex gap-2', active && 'invisible')}>
        {add && <Button data-testid="action-new" title={add.hint} disabled={!canAdd} onClick={add.run}><PlusIcon aria-hidden />{add.name ?? t('new')}</Button>}
        <Button variant="outline" data-testid="action-list-edit" disabled={active || saving || !mayEdit} onClick={() => editing.edit(row!, chosen!)}><PencilIcon aria-hidden />{t('edit')}</Button>
        {remove && <Button variant="outline" data-testid="action-list-delete" disabled={active || saving || !removal} onClick={() => { setAsked(removal!); setAsking(true); }}><Trash2Icon aria-hidden />{t('delete')}</Button>}
        {table && (
          <>
            <Button variant="outline" data-testid="action-table-discard" disabled={active || !waiting} onClick={() => { setAsked(discard); setAsking(true); }}><Undo2Icon aria-hidden />{t('discardAll')}</Button>
            <Button data-testid="action-table-save" disabled={active || !waiting} onClick={table.commit}><CheckIcon aria-hidden />{table.count ? t('saveCount', { count: table.count }) : t('save')}</Button>
          </>
        )}
      </div>
      <div className={cn('col-start-1 row-start-1 flex gap-2', !active && 'invisible')}>
        <Button variant="outline" data-testid="action-list-cancel" disabled={!active || saving} {...keepFocus} onClick={() => finish(true)}>{t('cancel')}</Button>
        <Button data-testid="action-list-save" disabled={!active || saving} {...keepFocus} onClick={() => (table ? table.commit() : finish())}><CheckIcon aria-hidden />{t(table?.count ? 'saveAll' : 'save')}</Button>
      </div>
      <ConfirmDialog open={asking} title={asked?.title ?? ''} text={asked?.text ?? ''} action={asked?.action ?? t('delete')}
        onCancel={() => setAsking(false)} onConfirm={() => { asked?.run(); setAsking(false); }} />
    </div>
  );
}
