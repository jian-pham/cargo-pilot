'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { Button } from '@/common/ui/button';
import { useCustomerState } from '../hooks';
import type { Customer } from '../types';

/** Activates a customer, or suspends it after a question. */
export function CustomerStateButton({ customer }: { customer: Customer }) {
  const t = useTranslations('customers');
  const [asking, setAsking] = useState(false);
  const change = useCustomerState(customer.id);
  const active = customer.state === 'ACTIVE';
  return (
    <>
      {change.isError && <FailureNotice error={change.error} />}
      <PanelButtons>
        <Button variant="outline" disabled={change.isPending} data-testid={active ? 'action-suspend' : 'action-activate'}
          onClick={() => (active ? setAsking(true) : change.mutate('activate'))}>{t(active ? 'suspend' : 'activate')}</Button>
      </PanelButtons>
      <ConfirmDialog open={asking} title={t('suspendTitle')} text={t('suspendText', { name: customer.name })} action={t('suspend')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); change.mutate('suspend'); }} />
    </>
  );
}
