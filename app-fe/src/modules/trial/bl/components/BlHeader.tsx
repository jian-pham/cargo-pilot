'use client';
import { Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { NewButton } from '@/common/components/record/NewButton';
import { useNavigate } from '@/common/navigation/links';
import { freeNewRecord } from '@/common/navigation/tabs';
import { Button } from '@/common/ui/button';

type Props = { title: string; /** Nothing to delete before it is saved. */ isSaved: boolean; canWrite: boolean; deleting: boolean; onDelete: () => void; /** The button that saves. */ children: ReactNode };

export function BlHeader({ title, isSaved, canWrite, deleting, onDelete, children }: Props) {
  const t = useTranslations('demoBl');
  const common = useTranslations('common');
  const nav = useNavigate();
  const [asking, setAsking] = useState(false);
  return (
    <header className="flex flex-wrap items-center gap-2">
      <h1 className="mr-auto text-xl font-semibold">{title}</h1>
      {canWrite && (
        <>
          {isSaved && <NewButton onClick={() => nav.push(freeNewRecord('ACC_OPR_DBL'))} />}
          {isSaved && <Button variant="outline" data-testid="action-delete" disabled={deleting} onClick={() => setAsking(true)}><Trash2Icon aria-hidden />{common('delete')}</Button>}
          {children}
        </>
      )}
      <ConfirmDialog open={asking} title={t('deleteTitle', { number: title })} text={t('deleteText')} action={common('delete')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); onDelete(); }} />
    </header>
  );
}
