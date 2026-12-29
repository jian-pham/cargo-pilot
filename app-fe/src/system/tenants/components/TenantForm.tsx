'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useSaveTenant } from '../hooks';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import type { Tenant } from '../types';

type Props = { tenant: Tenant; onSaved: () => void; onReload: () => void; onCancel: () => void };

/** The two facts of a tenant that may change. */
export function TenantForm({ tenant, onSaved, onReload, onCancel }: Props) {
  const system = useTranslations('system');
  const common = useTranslations('common');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(tenant);
  const save = useSaveTenant(start);
  const form = useAppForm({
    defaultValues: { name: start.name, language: start.language },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync(value);
        onSaved();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        <form.Fields canWrite>
          <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
          <form.AppField name="language">{(field) => <field.SelectInput label={common('language')} options={LANGUAGE_OPTIONS} />}</form.AppField>
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
