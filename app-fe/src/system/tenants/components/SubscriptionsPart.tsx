'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { showDate } from '@/common/form/date';
import type { useEditing } from '@/common/form/useEditing';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { Button } from '@/common/ui/button';
import type { Subscription, Tenant } from '../types';
import { SubscriptionForm } from './SubscriptionForm';

type Props = { tenant: Tenant; form: ReturnType<typeof useEditing>; busy: boolean };

export function SubscriptionsPart({ tenant, form, busy }: Props) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const columns: ListColumn<Subscription>[] = [
    { key: 'package', header: t('package'), cell: (s) => s.packageName },
    { key: 'startsOn', header: t('startsOn'), cell: (s) => showDate(s.startsOn) },
    { key: 'endsOn', header: t('endsOn'), cell: (s) => (s.endsOn ? showDate(s.endsOn) : t('noEnd')) },
  ];
  return (
    <>
      {form.saved && <Notice tone="success">{common('saved')}</Notice>}
      <CargoListGrid columns={columns} rowKey={(s) => s.id} empty={t('noSubscription')} onPage={() => {}}
        query={{ data: { data: tenant.subscriptions, meta: null }, error: null, isPlaceholderData: false, refetch: () => {} }} />
      {form.editing
        ? <SubscriptionForm key={form.round} code={tenant.code} onReload={form.reload} onCancel={form.cancel} onSaved={form.done} />
        : <PanelButtons><Button data-testid="action-add-subscription" disabled={busy} onClick={form.edit}>{t('addSubscription')}</Button></PanelButtons>}
    </>
  );
}
