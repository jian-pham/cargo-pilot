'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { PanelButtons } from '@/common/components/PanelButtons';
import { RecordPanel } from '@/common/components/RecordPanel';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { AppLink } from '@/common/navigation/links';
import { StateLabel } from '../shell/StateLabel';
import { PageFailure } from '../shell/Failures';
import { useCustomer, useCustomerState } from './hooks';
import type { Customer } from './types';

/** To read, and for what is not a value of the record. Its values are changed in the cells of the list. */
export function CustomerPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('customers');
  const { data, error, refetch } = useCustomer(panel.id);
  const customer = data?.data;
  if (!customer) return <RecordPanel panel={panel} title={t('one')}>{error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />}</RecordPanel>;
  return (
    <RecordPanel panel={panel} title={customer.code} note={customer.name} status={<StateLabel state={customer.state} />}>
      <DetailList items={[
        { label: t('contact'), value: customer.contact },
        { label: t('tenants'), value: customer.tenants > 0 ? (
          <AppLink href={`tenants?customer=${encodeURIComponent(customer.code)}`} className="text-primary hover:underline">{t('seeTenants')} ({customer.tenants})</AppLink>
        ) : 0 },
      ]} />
      <StateButton customer={customer} />
    </RecordPanel>
  );
}

function StateButton({ customer }: { customer: Customer }) {
  const t = useTranslations('customers');
  const errorText = useErrorText();
  const [asking, setAsking] = useState(false);
  const change = useCustomerState(customer.id);
  const active = customer.state === 'ACTIVE';
  return (
    <>
      {change.isError && <Notice tone="error">{errorText.message(change.error)}</Notice>}
      <PanelButtons>
        <Button variant="outline" disabled={change.isPending} data-testid={active ? 'action-suspend' : 'action-activate'}
          onClick={() => (active ? setAsking(true) : change.mutate('activate'))}>{t(active ? 'suspend' : 'activate')}</Button>
      </PanelButtons>
      <ConfirmDialog open={asking} title={t('suspendTitle')} text={t('suspendText', { name: customer.name })} action={t('suspend')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); change.mutate('suspend'); }} />
    </>
  );
}
