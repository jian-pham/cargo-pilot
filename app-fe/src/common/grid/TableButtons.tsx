'use client';
import { CheckIcon, PlusIcon, Undo2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { useReportUnsaved } from '@/common/navigation/unsaved';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';
import type { TableEditing } from './tableEditing';

/** A press leaves the keyboard in the open cell, so that Save takes along what stands in it. */
const keepFocus = { onMouseDown: (e: React.MouseEvent) => e.preventDefault() };

/** The buttons of a table whose cells are edited and saved together (ADR 0030). They stand in the line of the search box, never in the grid. */
export function TableButtons<T>({ table }: { table: TableEditing<T> }) {
  const t = useTranslations('common');
  const [asking, setAsking] = useState(false);
  const { count, sending, typing, add, commit, discard } = table;
  const canSave = !sending && (count > 0 || typing);
  useShortcuts({ ...(!sending && { 'list.new': add }), ...(canSave && { 'form.save': commit }) });
  useReportUnsaved(count > 0);
  return (
    <div className="flex gap-2" data-testid="table-buttons">
      <Button data-testid="action-new" disabled={sending} onClick={add}><PlusIcon aria-hidden />{t('new')}</Button>
      <Button variant="outline" data-testid="action-table-discard" disabled={sending || count === 0} onClick={() => setAsking(true)}><Undo2Icon aria-hidden />{t('discardAll')}</Button>
      {/* Wide enough for the number, so that the buttons beside it stay where they are. */}
      <Button className="min-w-30 tabular-nums" data-testid="action-table-save" disabled={!canSave} {...keepFocus} onClick={commit}><CheckIcon aria-hidden />{count ? t('saveCount', { count }) : t('save')}</Button>
      <ConfirmDialog open={asking} title={t('discardTitle')} text={t('discardText', { count })} action={t('discardAll')}
        onCancel={() => setAsking(false)} onConfirm={() => { discard(); setAsking(false); }} />
    </div>
  );
}
