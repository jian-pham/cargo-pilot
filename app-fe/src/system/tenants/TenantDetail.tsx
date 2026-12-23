'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { Notice } from '@/common/components/Notice';
import { showDate } from '@/common/form/date';
import { Button } from '@/common/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/common/ui/card';
import { PageLink } from '../shell/leave';
import { Page } from '../shell/Page';
import { StateLabel } from '../shell/StateLabel';
import { FirstAdministrator } from './FirstAdministrator';
import { useTenant, useTenantState } from './hooks';
import { usePlaceNames } from './places';
import { AddSubscription, ChangeConnection } from './TenantDialogs';
import { TenantForm } from './TenantForm';
import type { Subscription, Tenant } from './types';

export function TenantDetail({ code }: { code: string }) {
  const errorText = useErrorText();
  const common = useTranslations('common');
  const { data, error } = useTenant(code);
  if (data) return <Detail tenant={data.data} />;
  if (error) return <Notice tone="error">{errorText.message(error)}</Notice>;
  return <p className="text-muted-foreground">{common('loading')}</p>;
}

function Detail({ tenant }: { tenant: Tenant }) {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const errorText = useErrorText();
  const places = usePlaceNames();
  const state = useTenantState(tenant.code);
  const { connection } = tenant;
  return (
    <Page title={tenant.name} status={<StateLabel state={tenant.state} />} actions={<>
      {tenant.state === 'ACTIVE' && <FirstAdministrator code={tenant.code} />}
      {tenant.state !== 'CLOSED' && <StateButton tenant={tenant} busy={state.isPending} change={state.mutate} />}
    </>}>
      {state.isError && <Notice tone="error">{errorText.message(state.error)}</Notice>}
      {tenant.stateReason && <Notice tone="error">{t('stateReason', { reason: tenant.stateReason })}</Notice>}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Section title={t('company')} action={<PageLink href={`/system/log?tenant=${encodeURIComponent(tenant.code)}`} className="
          text-primary
          hover:underline
        ">{t('seeLog')}</PageLink>}>
          <Facts of={[
            [system('code'), tenant.code],
            [t('customer'), `${tenant.customerCode} · ${tenant.customerName}`],
            [t('country'), places.country(tenant.country)],
            [t('currency'), `${tenant.currency} · ${places.currency(tenant.currency)}`],
            [t('timeZone'), tenant.timeZone],
          ]} />
          <TenantForm tenant={tenant} />
        </Section>
        <Section title={t('connection')} action={<ChangeConnection tenant={tenant} />}>
          <Facts of={[
            [t('host'), `${connection.host}:${connection.port}`],
            [t('databaseName'), connection.databaseName],
            [t('username'), connection.username],
            [t('poolSize'), connection.poolSize],
          ]} />
        </Section>
      </div>
      <Subscriptions tenant={tenant} />
    </Page>
  );
}

function Section({ title, action, children }: { title: string; action: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle><CardAction>{action}</CardAction></CardHeader>
      <CardContent className="grid gap-4">{children}</CardContent>
    </Card>
  );
}

function Facts({ of }: { of: [name: string, value: ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[12rem_1fr] gap-x-4 gap-y-2">
      {of.map(([name, value]) => <div key={name} className="contents"><dt className="text-muted-foreground">{name}</dt><dd className="
        wrap-break-word
      ">{value}</dd></div>)}
    </dl>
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

function Subscriptions({ tenant }: { tenant: Tenant }) {
  const t = useTranslations('tenants');
  const columns: ListColumn<Subscription>[] = [
    { key: 'package', header: t('package'), cell: (s) => s.packageName },
    { key: 'startsOn', header: t('startsOn'), cell: (s) => showDate(s.startsOn) },
    { key: 'endsOn', header: t('endsOn'), cell: (s) => (s.endsOn ? showDate(s.endsOn) : t('noEnd')) },
  ];
  return (
    <section className="grid gap-3">
      <header className="flex items-center justify-between"><h2 className="text-base font-medium">{t('subscriptions')}</h2><AddSubscription tenant={tenant} /></header>
      <ListTable columns={columns} rowKey={(s) => s.id} empty={t('noSubscription')} onPage={() => {}}
        query={{ data: { data: tenant.subscriptions, meta: null }, error: null, isPlaceholderData: false, refetch: () => {} }} />
    </section>
  );
}
