'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { MadeLink } from '@/common/components/OneTimeLink';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useSaveAdministrator } from './hooks';
import type { Administrator } from './types';

/** `made` is the link of a new one. `onReload` starts over from what the backend holds now, when somebody else was faster. */
type Props = { administrator: Administrator | null; onSaved: (administrator: Administrator, made?: MadeLink) => void; onReload: () => void; onCancel?: () => void };

export function AdministratorForm({ administrator, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(administrator);
  const save = useSaveAdministrator(start);
  const form = useAppForm({
    defaultValues: { loginId: start?.loginId ?? '', displayName: start?.displayName ?? '', active: start?.active ?? true },
    onSubmit: async ({ value }) => {
      try {
        const { administrator: saved, made } = await save.mutateAsync({ ...value, loginId: value.loginId.trim() });
        onSaved(saved, made);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        <p className="text-muted-foreground">{t(start ? 'editText' : 'newText')}</p>
        <form.Fields canWrite>
          <form.AppField name="loginId" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('loginId')} maxLength={100} autoComplete="off" disabled={!!start} />}</form.AppField>
          <form.AppField name="displayName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
          {start && <form.AppField name="active">{(field) => <field.CheckInput label={system('ACTIVE')} />}</form.AppField>}
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
