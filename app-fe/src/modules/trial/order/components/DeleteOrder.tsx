'use client';
import { Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { Button } from '@/common/ui/button';

/** Asks first. Whether the order may go is decided in the backend, where an option has its say. */
export function DeleteOrder({ number, deleting, onDelete }: { number: string; deleting: boolean; onDelete: () => void }) {
  const t = useTranslations('demoOrder');
  const name = useTranslations('common')('delete');
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button variant="outline" data-testid="action-delete" disabled={deleting} onClick={() => setAsking(true)}><Trash2Icon aria-hidden />{name}</Button>
      <ConfirmDialog open={asking} title={t('deleteTitle', { number })} text={t('deleteText')} action={name} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); onDelete(); }} />
    </>
  );
}
