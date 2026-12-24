'use client';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useSaveTenant } from './hooks';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import type { Tenant } from './types';

const valuesOf = ({ name, language }: Tenant) => ({ name, language });

/** The two facts of a tenant that may change. */
export function TenantForm({ tenant }: { tenant: Tenant }) {
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const save = useSaveTenant(tenant);
  const form = useAppForm({
    defaultValues: valuesOf(tenant),
    onSubmit: async ({ value, formApi }) => {
      try {
        const { data } = await save.mutateAsync(value);
        if (formApi.state.values === value) formApi.reset(valuesOf(data));
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        <div className="grid grid-cols-[1fr_10rem] items-start gap-4">
          <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
          <form.AppField name="language">{(field) => <field.SelectInput label={common('language')} options={LANGUAGE_OPTIONS} />}</form.AppField>
        </div>
        {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
        {save.isSuccess && <Notice tone="success">{common('saved')}</Notice>}
        <div><form.SubmitButton>{common('save')}</form.SubmitButton></div>
      </form.Frame>
    </form.AppForm>
  );
}
