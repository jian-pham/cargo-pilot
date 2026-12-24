'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { DetailList } from '@/common/components/DetailList';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { showDate } from '@/common/form/date';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { PageLink } from '../shell/leave';
import { StateLabel } from '../shell/StateLabel';
import { PageFailure } from '../shell/Failures';
import { useEditing } from '../shell/useEditing';
import { FirstAdministrator } from './FirstAdministrator';
import { useTenant, useTenantState } from './hooks';
import { usePlaceNames } from './places';
import { AddSubscription, ChangeConnection } from './TenantDialogs';
import { TenantForm } from './TenantForm';
import type { Subscription, Tenant } from './types';

/** A tenant that exists. A new one has too many fields for a panel, so it is made on a page of its own. */
export function TenantPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const { data, error, refetch } = useTenant(panel.id);
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const tenant = data?.data;
  if (!tenant) return <RecordPanel panel={panel} title={panel.id}>{error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />}</RecordPanel>;
  return (
    <RecordPanel panel={panel} title={tenant.code} note={tenant.name} status={<StateLabel state={tenant.state} />} onEdit={editing ? undefined : edit} views={[
      { key: 'connection', name: t('connection'), content: <ConnectionFacts tenant={tenant} /> },
      { key: 'subscriptions', name: t('subscriptions'), content: <Subscriptions tenant={tenant} /> },
    ]}>
      {editing ? <TenantForm key={round} tenant={tenant} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && <Notice tone="success">{common('saved')}</Notice>}
          <Facts tenant={tenant} />
        </>
      )}
    </RecordPanel>
  );
}

function Facts({ tenant }: { tenant: Tenant }) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const places = usePlaceNames();
  const state = useTenantState(tenant.code);
  return (
    <>
      {state.isError && <Notice tone="error">{errorText.message(state.error)}</Notice>}
      {tenant.stateReason && <Notice tone="error">{t('stateReason', { reason: tenant.stateReason })}</Notice>}
      <DetailList items={[
        { label: t('customer'), value: `${tenant.customerCode} · ${tenant.customerName}` },
        { label: t('country'), value: places.country(tenant.country) },
        { label: t('currency'), value: `${tenant.currency} · ${places.currency(tenant.currency)}` },
        { label: t('timeZone'), value: tenant.timeZone },
        { label: common('language'), value: LANGUAGE_OPTIONS.find(({ value }) => value === tenant.language)?.label },
      ]} />
      <PageLink href={`log?tenant=${encodeURIComponent(tenant.code)}`} className="justify-self-start text-primary hover:underline">{t('seeLog')}</PageLink>
      <div className="flex flex-wrap gap-2">
        {tenant.state !== 'CLOSED' && <StateButton tenant={tenant} busy={state.isPending} change={state.mutate} />}
        {tenant.state === 'ACTIVE' && <FirstAdministrator code={tenant.code} />}
      </div>
    </>
  );
}

function StateButton({ tenant, busy, change }: { tenant: Tenant; busy: boolean; change: (action: 'activate' | 'suspend') => void }) {
  const t = useTranslations('tenants');
  const [asking, setAsking] = useState(false);
  if (tenant.state !== 'ACTIVE') return <Button data-testid="action-activate" disabled={busy} onClick={() => change('activate')}>{t(busy ? 'activating' : 'activate')}</Button>;
  return (
    <>
      <Button variant="outline" data-testid="action-suspend" disabled={busy} onClick={() => setAsking(true)}>{t('suspend')}</Button>
      <ConfirmDialog open={asking} title={t('suspendTitle')} text={t('suspendText', { name: tenant.name })} action={t('suspend')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); change('suspend'); }} />
    </>
  );
}

function ConnectionFacts({ tenant }: { tenant: Tenant }) {
  const t = useTranslations('tenants');
  const { connection } = tenant;
  return (
    <>
      <DetailList items={[
        { label: t('host'), value: `${connection.host}:${connection.port}` },
        { label: t('databaseName'), value: connection.databaseName },
        { label: t('username'), value: connection.username },
        { label: t('poolSize'), value: connection.poolSize },
      ]} />
      <div><ChangeConnection tenant={tenant} /></div>
    </>
  );
}

function Subscriptions({ tenant }: { tenant: Tenant }) {
  const t = useTranslations('tenants');
  const columns: ListColumn<Subscription>[] = [
    { key: 'package', header: t('package'), cell: (s) => s.packageName },
    { key: 'startsOn', header: t('startsOn'), cell: (s) => showDate(s.startsOn) },
    { key: 'endsOn', header: t('endsOn'), cell: (s) => (s.endsOn ? showDate(s.endsOn) : t('noEnd')) },
  ];
  return (
    <>
      <CargoListGrid columns={columns} rowKey={(s) => s.id} empty={t('noSubscription')} onPage={() => {}}
        query={{ data: { data: tenant.subscriptions, meta: null }, error: null, isPlaceholderData: false, refetch: () => {} }} />
      <div><AddSubscription tenant={tenant} /></div>
    </>
  );
}
