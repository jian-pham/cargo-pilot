'use client';
import { useTranslations } from 'next-intl';
import { useAppForm } from '@/common/form';
import { ConnectionFields, type ConnectionValues } from './ConnectionFields';
import { DialogEnd, FormDialog } from './FormDialog';
import { useAddSubscription, useChangeConnection } from './hooks';
import { EMPTY_SUBSCRIPTION, SUBSCRIPTION_FIELDS, SubscriptionFields, toSubscription } from './SubscriptionFields';
import type { Connection, Tenant } from './types';

type FormProps = { tenant: Tenant; close: () => void };

export function ChangeConnection({ tenant }: { tenant: Tenant }) {
  const t = useTranslations('tenants');
  return (
    <FormDialog name="change-connection" action={t('change')} title={t('changeConnection')} text={t('passwordAgain')} wide>
      {(close) => <ConnectionForm tenant={tenant} close={close} />}
    </FormDialog>
  );
}

function ConnectionForm({ tenant, close }: FormProps) {
  const common = useTranslations('common');
  const change = useChangeConnection(tenant.code);
  const connection: ConnectionValues = { ...tenant.connection, password: '' };
  const form = useAppForm({
    defaultValues: { connection },
    onSubmit: async ({ value }) => {
      try {
        await change.mutateAsync(value.connection as Connection);
        close();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={change.error} className="grid gap-4">
        <ConnectionFields form={form} fields="connection" />
        <DialogEnd error={change.error} onCancel={close}><form.SubmitButton>{common('save')}</form.SubmitButton></DialogEnd>
      </form.Frame>
    </form.AppForm>
  );
}

export function AddSubscription({ tenant }: { tenant: Tenant }) {
  const t = useTranslations('tenants');
  return (
    <FormDialog name="add-subscription" action={t('addSubscription')} title={t('addSubscription')} text={t('subscriptionText')}>
      {(close) => <SubscriptionForm tenant={tenant} close={close} />}
    </FormDialog>
  );
}

function SubscriptionForm({ tenant, close }: FormProps) {
  const common = useTranslations('common');
  const add = useAddSubscription(tenant.code);
  const form = useAppForm({
    defaultValues: EMPTY_SUBSCRIPTION,
    onSubmit: async ({ value }) => {
      try {
        await add.mutateAsync(toSubscription(value));
        close();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={add.error} className="grid gap-4">
        <SubscriptionFields form={form} fields={SUBSCRIPTION_FIELDS} />
        <DialogEnd error={add.error} onCancel={close}><form.SubmitButton>{common('save')}</form.SubmitButton></DialogEnd>
      </form.Frame>
    </form.AppForm>
  );
}
