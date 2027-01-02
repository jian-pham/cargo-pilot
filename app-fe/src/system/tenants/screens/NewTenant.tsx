'use client';
import { useTranslations } from 'next-intl';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { useTabPlace } from '@/common/navigation/tab-context';
import { useTabs } from '@/common/navigation/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/common/ui/card';
import { Page } from '../../shell/Page';
import { COMPANY_FIELDS, CompanyFields, EMPTY_COMPANY } from '../components/CompanyFields';
import { ConnectionFields, EMPTY_CONNECTION } from '../components/ConnectionFields';
import { EMPTY_SUBSCRIPTION, SUBSCRIPTION_FIELDS, SubscriptionFields, toSubscription } from '../components/SubscriptionFields';
import { useCreateTenant } from '../hooks';
import type { Connection } from '../types';

const EMPTY = { ...EMPTY_COMPANY, connection: EMPTY_CONNECTION, ...EMPTY_SUBSCRIPTION };

export function NewTenant() {
  const t = useTranslations('tenants');
  const common = useTranslations('common');
  const nav = useNavigate();
  const tab = useTabPlace();
  const create = useCreateTenant();
  const form = useAppForm({
    defaultValues: EMPTY,
    onSubmit: async ({ value }) => {
      try {
        // The checks of the fields leave no number empty.
        const { data } = await create.mutateAsync({ ...value, ...toSubscription(value), connection: value.connection as Connection });
        // The form is done with, so its tab goes, and the list shows what was made of it.
        const { tabs, set } = useTabs.getState();
        set(tabs.filter((other) => other.key !== tab?.key));
        nav.replace(`tenants${withOpen(tabs.find(({ path }) => path === 'tenants')?.search ?? '', data.code)}`);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <Page title={t('new')}>
      <form.AppForm>
        <form.Frame refusal={create.error} className="grid max-w-3xl gap-4">
          <Card>
            <CardHeader><CardTitle>{t('company')}</CardTitle></CardHeader>
            <CardContent className="grid items-start gap-4 @md:grid-cols-2"><CompanyFields form={form} fields={COMPANY_FIELDS} /></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t('connection')}</CardTitle></CardHeader>
            <CardContent className="grid gap-4"><ConnectionFields form={form} fields="connection" /></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t('subscription')}</CardTitle></CardHeader>
            <CardContent><SubscriptionFields form={form} fields={SUBSCRIPTION_FIELDS} /></CardContent>
          </Card>
          {create.isError && <SaveFailure error={create.error} />}
          <div><form.SubmitButton disabled={create.isSuccess}>{common('save')}</form.SubmitButton></div>
        </form.Frame>
      </form.AppForm>
    </Page>
  );
}
