'use client';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { Button } from '@/common/ui/button';
import { Card, CardContent } from '@/common/ui/card';
import { PageLink } from '../shell/leave';
import { Page } from '../shell/Page';
import { StateLabel } from '../shell/StateLabel';
import { useCustomer, useCustomerState, useSaveCustomer } from './hooks';
import type { Customer } from './types';

export function CustomerForm({ id }: { id: string }) {
  const errorText = useErrorText();
  const common = useTranslations('common');
  const { data, error } = useCustomer(id);
  if (error) return <Notice tone="error">{errorText.message(error)}</Notice>;
  if (id !== 'new' && !data) return <p className="text-muted-foreground">{common('loading')}</p>;
  return <Editor customer={data?.data ?? null} />;
}

const valuesOf = (customer: Customer | null) => ({ code: customer?.code ?? '', name: customer?.name ?? '', contact: customer?.contact ?? '' });

function Editor({ customer }: { customer: Customer | null }) {
  const t = useTranslations('customers');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const router = useRouter();
  const save = useSaveCustomer(customer);
  const form = useAppForm({
    defaultValues: valuesOf(customer),
    onSubmit: async ({ value, formApi }) => {
      try {
        const { data } = await save.mutateAsync({ ...value, contact: value.contact || null });
        if (formApi.state.values === value) formApi.reset(valuesOf(data));
        if (!customer) router.replace(`/customers/${data.id}`);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <Page title={customer?.name ?? t('new')} status={customer && <StateLabel state={customer.state} />} actions={customer && <StateButton customer={customer} />}>
      <form.AppForm>
        <form.Frame refusal={save.error} className="grid max-w-2xl gap-4">
          <Card>
            <CardContent className="grid gap-4">
              <form.AppField name="code" validators={{ onSubmit: required }}>
                {(field) => <field.TextInput label={system('code')} maxLength={30} upperCase disabled={!!customer} />}
              </form.AppField>
              <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
              <form.AppField name="contact">{(field) => <field.TextInput label={t('contact')} maxLength={200} />}</form.AppField>
            </CardContent>
          </Card>
          {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
          {save.isSuccess && <Notice tone="success">{common('saved')}</Notice>}
          <div className="flex items-center gap-4">
            <form.SubmitButton>{common('save')}</form.SubmitButton>
            {customer && customer.tenants > 0 && (
              <PageLink href={`/tenants?customer=${encodeURIComponent(customer.code)}`} className="text-primary hover:underline">{t('seeTenants')} ({customer.tenants})</PageLink>
            )}
          </div>
        </form.Frame>
      </form.AppForm>
    </Page>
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
      {change.isError && <Notice tone="error" className="w-auto">{errorText.message(change.error)}</Notice>}
      <Button variant="outline" disabled={change.isPending} data-testid={active ? 'action-suspend' : 'action-activate'} onClick={() => (active ? setAsking(true) : change.mutate('activate'))}>
        {t(active ? 'suspend' : 'activate')}
      </Button>
      <ConfirmDialog open={asking} title={t('suspendTitle')} text={t('suspendText', { name: customer.name })} action={t('suspend')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); change.mutate('suspend'); }} />
    </>
  );
}
