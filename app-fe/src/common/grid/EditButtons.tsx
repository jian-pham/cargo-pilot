'use client';
import { CheckIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { cn } from 'cn';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import type { RowEditing } from './rowEditing';
import type { RowAction, RowActions } from './RowMenu';

type Props<T> = {
  editing: RowEditing<T>;
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  /** Edit and Delete do what the menu of the row does, and rest where it does not offer that. */
  actions: RowActions<T>;
  /** Leave it out where nothing can be added. `name` when "New" alone does not say what, and `hint` where it goes. */
  add?: { run: () => void; name?: string; hint?: string; disabled?: boolean };
  /** For a list whose records can be deleted. */
  deletes?: true;
};
/** A press leaves the keyboard in the editor of the row, so nothing is saved or given up before the button is asked. */
const keepFocus = { onMouseDown: (e: React.MouseEvent) => e.preventDefault() };

/**
 * The buttons of a list whose records are changed in their row (ADR 0026). They stand in the line of the search box, never in the grid.
 * While a row is open, Cancel and Save take the place of the others, in the same room, so the line does not move.
 */
export function EditButtons<T>({ editing, rows, rowKey, actions, add, deletes }: Props<T>) {
  const t = useTranslations('common');
  const [asked, setAsked] = useState<RowAction | null>(null);
  const [asking, setAsking] = useState(false);
  const { active, saving, chosen, finish } = editing;
  const row = chosen === null ? undefined : rows?.find((one) => rowKey(one) === chosen);
  const can = row ? actions.of(row) : [];
  const edit = can.find(({ key, disabled }) => key === 'edit' && !disabled);
  const remove = can.find(({ key, disabled }) => key === 'delete' && !disabled);
  const canAdd = add && !active && !add.disabled;
  useShortcuts(canAdd ? { 'list.new': add.run } : {});
  return (
    <div className="grid justify-items-end" data-testid="edit-buttons">
      <div className={cn('col-start-1 row-start-1 flex gap-2', active && 'invisible')}>
        {add && <Button data-testid="action-new" title={add.hint} disabled={!canAdd} onClick={add.run}><PlusIcon aria-hidden />{add.name ?? t('new')}</Button>}
        <Button variant="outline" data-testid="action-list-edit" disabled={active || !edit} onClick={() => edit?.run()}><PencilIcon aria-hidden />{t('edit')}</Button>
        {deletes && <Button variant="outline" data-testid="action-list-delete" disabled={active || !remove} onClick={() => { setAsked(remove!); setAsking(true); }}><Trash2Icon aria-hidden />{t('delete')}</Button>}
      </div>
      <div className={cn('col-start-1 row-start-1 flex gap-2', !active && 'invisible')}>
        <Button variant="outline" data-testid="action-list-cancel" disabled={!active || saving} {...keepFocus} onClick={() => finish(true)}>{t('cancel')}</Button>
        <Button data-testid="action-list-save" disabled={!active || saving} {...keepFocus} onClick={() => finish()}><CheckIcon aria-hidden />{t('save')}</Button>
      </div>
      <ConfirmDialog open={asking} title={asked?.confirm?.title ?? ''} text={asked?.confirm?.text ?? ''} action={t('delete')}
        onCancel={() => setAsking(false)} onConfirm={() => { asked?.run(); setAsking(false); }} />
    </div>
  );
}
