'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { Notice } from '@/common/components/feedback/Notice';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import { usePlaceNames } from '@/common/form/places';
import { AppLink } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { useTenantState } from '../hooks';
import type { Tenant } from '../types';
import { TenantStateButton } from './TenantStateButton';

/** The details of a tenant to read, and what can be done with it. */
export function TenantFacts({ tenant, busy, onFirstAdministrator }: { tenant: Tenant; busy: boolean; onFirstAdministrator: () => void }) {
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
        {tenant.state !== 'CLOSED' && <TenantStateButton tenant={tenant} busy={state.isPending} change={state.mutate} />}
        {tenant.state === 'ACTIVE' && <Button variant="outline" data-testid="action-first-administrator" disabled={busy} onClick={onFirstAdministrator}>{t('firstAdministrator')}</Button>}
      </PanelButtons>
    </>
  );
}
