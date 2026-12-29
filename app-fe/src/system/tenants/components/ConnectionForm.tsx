'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { ConnectionFields, type ConnectionValues } from './ConnectionFields';
import { useChangeConnection } from '../hooks';
import type { Connection, Tenant } from '../types';

type Props = { tenant: Tenant; onSaved: () => void; onReload: () => void; onCancel: () => void };

export function ConnectionForm({ tenant, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('tenants');
  const change = useChangeConnection(tenant.code);
  const [connection] = useState<ConnectionValues>({ ...tenant.connection, password: '' });
  const form = useAppForm({
    defaultValues: { connection },
    onSubmit: async ({ value }) => {
      try {
        await change.mutateAsync(value.connection as Connection);
        onSaved();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={change.error} className="grid gap-4" data-testid="form-connection">
        <p className="text-muted-foreground">{t('passwordAgain')}</p>
        <form.Fields canWrite className="grid gap-4"><ConnectionFields form={form} fields="connection" /></form.Fields>
        {change.isError && <SaveFailure error={change.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
