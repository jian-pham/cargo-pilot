'use client';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { useSetup } from '@/common/settings/setup';
import { Button } from '@/common/ui/button';
import { FieldSet } from '@/common/ui/field';
import { useFormContext } from '../context';
import { SubmitButton } from './Frame';

/** The fields of a record. They rest while they are being saved: what is typed then would be lost when the form closes. */
export function Fields({ canWrite, className, children }: { canWrite: boolean; className?: string; children: ReactNode }) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(busy) => <FieldSet disabled={busy || !canWrite} className={cn('min-w-0', className)}>{children}</FieldSet>}
    </form.Subscribe>
  );
}

/** Save, and Cancel for a form that takes the place of something to read. Neither while the form is set up: no record is saved then. */
export function Buttons({ canWrite, onCancel }: { canWrite: boolean; onCancel?: () => void }) {
  const t = useTranslations('common');
  if (useSetup()) return null;
  return (
    <PanelButtons>
      {onCancel && <Button variant="outline" data-testid="action-cancel-edit" onClick={onCancel}>{t('cancel')}</Button>}
      {canWrite && <SubmitButton>{t('save')}</SubmitButton>}
    </PanelButtons>
  );
}
