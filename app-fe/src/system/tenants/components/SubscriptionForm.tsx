'use client';
import { useTranslations } from 'next-intl';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { useAddSubscription } from '../hooks';
import { EMPTY_SUBSCRIPTION, SUBSCRIPTION_FIELDS, SubscriptionFields, toSubscription } from './SubscriptionFields';

type Props = { code: string; onSaved: () => void; onReload: () => void; onCancel: () => void };

export function SubscriptionForm({ code, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('tenants');
  const add = useAddSubscription(code);
  const form = useAppForm({
    defaultValues: EMPTY_SUBSCRIPTION,
    onSubmit: async ({ value }) => {
      try {
        await add.mutateAsync(toSubscription(value));
        onSaved();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={add.error} className="grid gap-4" data-testid="form-subscription">
        <h3 className="font-semibold">{t('addSubscription')}</h3>
        <p className="text-muted-foreground">{t('subscriptionText')}</p>
        <form.Fields canWrite><SubscriptionFields form={form} fields={SUBSCRIPTION_FIELDS} /></form.Fields>
        {add.isError && <SaveFailure error={add.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
