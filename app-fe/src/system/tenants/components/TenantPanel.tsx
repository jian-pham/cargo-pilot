'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { DetailList } from '@/common/components/DetailList';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { type MadeLink, OneTimeLink } from '@/common/components/OneTimeLink';
import { PanelButtons } from '@/common/components/PanelButtons';
import { RecordPanel } from '@/common/components/RecordPanel';
import { FailureNotice } from '@/common/components/SaveFailure';
import { showDate } from '@/common/form/date';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { AppLink } from '@/common/navigation/links';
import { StateLabel } from '../../shell/StateLabel';
import { PageFailure } from '../../shell/Failures';
import { useEditing } from '@/common/form/useEditing';
import { ConnectionForm } from './ConnectionForm';
import { FirstAdministratorForm } from './FirstAdministratorForm';
import { useTenant, useTenantLogic, useTenantState } from '../hooks';
import { usePlaceNames } from '@/common/form/places';
import { LogicPart } from './LogicPart';
import { SubscriptionForm } from './SubscriptionForm';
import { TenantForm } from './TenantForm';
import type { Subscription, Tenant } from '../types';

type Editing = ReturnType<typeof useEditing>;

/** A tenant that exists. A new one has too many fields for a panel, so it is made on a page of its own. One form is open at a time, so Ctrl+S has one meaning. */
export function TenantPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const { data, error, refetch } = useTenant(panel.id);
  const details = useEditing(refetch);
  const connection = useEditing(refetch);
  const subscription = useEditing(refetch);
  const administrator = useEditing(refetch);
  const logicQuery = useTenantLogic(panel.id, panel.view === 'logic');
  const logic = useEditing(logicQuery.refetch);
  const [link, setLink] = useState<{ made: MadeLink; name: string } | null>(null);
  const busy = [details, connection, subscription, logic, administrator].some(({ editing }) => editing);
  const tenant = data?.data;
  if (!tenant) return <RecordPanel panel={panel} title={panel.id}>{error ? <PageFailure error={error} onRetry={refetch} /> : <Loading />}</RecordPanel>;
  return (
    <RecordPanel panel={panel} title={tenant.code} failure={error} note={tenant.name} status={<StateLabel state={tenant.state} />} onEdit={busy ? undefined : details.edit} views={[
      { key: 'connection', name: t('connection'), keep: connection.editing, content: <ConnectionPart tenant={tenant} form={connection} busy={busy} /> },
      { key: 'subscriptions', name: t('subscriptions'), keep: subscription.editing, content: <Subscriptions tenant={tenant} form={subscription} busy={busy} /> },
      { key: 'logic', name: t('logic'), keep: logic.editing, content: <LogicPart query={logicQuery} form={logic} busy={busy} /> },
    ]}>
      {link && <OneTimeLink {...link} onClose={() => setLink(null)} />}
      {details.editing && <TenantForm key={details.round} tenant={tenant} onReload={details.reload} onCancel={details.cancel} onSaved={details.done} />}
      {administrator.editing && (
        <FirstAdministratorForm key={administrator.round} code={tenant.code} onReload={administrator.reload} onCancel={administrator.cancel}
          onMade={(made, name) => { setLink({ made, name }); administrator.done(); }} />
      )}
      {!details.editing && !administrator.editing && (
        <>
          {details.saved && <Notice tone="success">{common('saved')}</Notice>}
          <Facts tenant={tenant} busy={busy} onFirstAdministrator={() => { setLink(null); administrator.edit(); }} />
        </>
      )}
    </RecordPanel>
  );
}

function Facts({ tenant, busy, onFirstAdministrator }: { tenant: Tenant; busy: boolean; onFirstAdministrator: () => void }) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const places = usePlaceNames();
  const state = useTenantState(tenant.code);
  return (
    <>
      {state.isError && <FailureNotice error={state.error} />}
      {tenant.stateReason && <Notice tone="error">{t('stateReason', { reason: tenant.stateReason })}</Notice>}
      <DetailList items={[
        { label: t('customer'), value: `${tenant.customerCode} · ${tenant.customerName}` },
        { label: t('country'), value: places.country(tenant.country) },
        { label: t('currency'), value: `${tenant.currency} · ${places.currency(tenant.currency)}` },
        { label: t('timeZone'), value: tenant.timeZone },
        { label: common('language'), value: LANGUAGE_OPTIONS.find(({ value }) => value === tenant.language)?.label },
      ]} />
      <AppLink href={`log?tenant=${encodeURIComponent(tenant.code)}`} className="justify-self-start text-primary hover:underline">{t('seeLog')}</AppLink>
      <PanelButtons>
        {tenant.state !== 'CLOSED' && <StateButton tenant={tenant} busy={state.isPending} change={state.mutate} />}
        {tenant.state === 'ACTIVE' && <Button variant="outline" data-testid="action-first-administrator" disabled={busy} onClick={onFirstAdministrator}>{t('firstAdministrator')}</Button>}
      </PanelButtons>
    </>
  );
}

function StateButton({ tenant, busy, change }: { tenant: Tenant; busy: boolean; change: (action: 'activate' | 'suspend') => void }) {
  const t = useTranslations('tenants');
  const [asking, setAsking] = useState(false);
  if (tenant.state !== 'ACTIVE') return <Button variant="outline" data-testid="action-activate" disabled={busy} onClick={() => change('activate')}>{t(busy ? 'activating' : 'activate')}</Button>;
  return (
    <>
      <Button variant="outline" data-testid="action-suspend" disabled={busy} onClick={() => setAsking(true)}>{t('suspend')}</Button>
      <ConfirmDialog open={asking} title={t('suspendTitle')} text={t('suspendText', { name: tenant.name })} action={t('suspend')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); change('suspend'); }} />
    </>
  );
}

type PartProps = { tenant: Tenant; form: Editing; busy: boolean };

function ConnectionPart({ tenant, form, busy }: PartProps) {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const { connection } = tenant;
  if (form.editing) return <ConnectionForm key={form.round} tenant={tenant} onReload={form.reload} onCancel={form.cancel} onSaved={form.done} />;
  return (
    <>
      {form.saved && <Notice tone="success">{common('saved')}</Notice>}
      <DetailList items={[
        { label: t('host'), value: `${connection.host}:${connection.port}` },
        { label: t('databaseName'), value: connection.databaseName },
        { label: t('username'), value: connection.username },
        { label: t('poolSize'), value: connection.poolSize },
      ]} />
      <PanelButtons><Button data-testid="action-change-connection" disabled={busy} onClick={form.edit}>{t('changeConnection')}</Button></PanelButtons>
    </>
  );
}

function Subscriptions({ tenant, form, busy }: PartProps) {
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
