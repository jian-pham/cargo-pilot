'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { Card, CardContent, CardHeader, CardTitle } from '@/common/ui/card';
import { useCustomers } from '../customers/hooks';
import { Page } from '../shell/Page';
import { withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { useTab } from '@/common/navigation/tab-context';
import { useTabs } from '@/common/navigation/tabs';
import { ConnectionFields, EMPTY_CONNECTION } from './ConnectionFields';
import { useCreateTenant } from './hooks';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import { usePlaces } from '@/common/form/places';
import { EMPTY_SUBSCRIPTION, SUBSCRIPTION_FIELDS, SubscriptionFields, toSubscription } from './SubscriptionFields';
import type { Connection } from './types';

const EMPTY = {
  customerCode: '', code: '', name: '', country: '', currency: '', timeZone: '', language: 'en', connection: EMPTY_CONNECTION, ...EMPTY_SUBSCRIPTION,
};
/** Users type the code to sign in, so it has the plainest letters only. */
const tenantCode = ({ value }: { value: string }) => required({ value }) ?? (/^[a-z][a-z0-9-]*$/.test(value) ? undefined : 'tenantCode');

export function NewTenant() {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const nav = useNavigate();
  const tab = useTab();
  const places = usePlaces();
  const [q, search] = useState('');
  const customers = useCustomers({ q }).data?.data ?? [];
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
            <CardContent className="grid grid-cols-2 items-start gap-4">
              <form.AppField name="customerCode" validators={{ onSubmit: required }}>
                {(field) => <field.ComboInput label={t('customer')} className="col-span-2" onSearch={search} options={customers.map((c) => ({
                  value: c.code, label: `${c.code} · ${c.name}${c.state === 'ACTIVE' ? '' : ` (${system(c.state)})`}`,
                }))} />}
              </form.AppField>
              <form.AppField name="code" validators={{ onSubmit: tenantCode }}>{(field) => <field.TextInput label={t('codeForever')} maxLength={30} autoComplete="off" />}</form.AppField>
              <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
              <form.AppField name="country" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label={t('country')} options={places.countries} />}</form.AppField>
              <form.AppField name="currency" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label={t('currency')} options={places.currencies} />}</form.AppField>
              <form.AppField name="timeZone" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label={t('timeZone')} options={places.timeZones} />}</form.AppField>
              <form.AppField name="language">{(field) => <field.SelectInput label={common('language')} options={LANGUAGE_OPTIONS} />}</form.AppField>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t('connection')}</CardTitle></CardHeader>
            <CardContent className="grid gap-4"><ConnectionFields form={form} fields="connection" /></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t('subscription')}</CardTitle></CardHeader>
            <CardContent><SubscriptionFields form={form} fields={SUBSCRIPTION_FIELDS} /></CardContent>
          </Card>
          {create.isError && <Notice tone="error">{errorText.message(create.error)}</Notice>}
          <div><form.SubmitButton disabled={create.isSuccess}>{common('save')}</form.SubmitButton></div>
        </form.Frame>
      </form.AppForm>
    </Page>
  );
}
