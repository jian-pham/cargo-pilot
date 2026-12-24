'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useSaveAdministrator } from './hooks';
import type { Administrator } from './types';

/** `onReload` starts over from what the backend holds now, when somebody else was faster. */
type Props = { administrator: Administrator; onSaved: () => void; onReload: () => void; onCancel: () => void };

/** For an administrator that is open in the panel, also when no row of the list shows it. In the list it is changed in its row, and only there a new one is added. */
export function AdministratorForm({ administrator, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(administrator);
  const save = useSaveAdministrator();
  const form = useAppForm({
    defaultValues: { displayName: start.displayName, active: start.active },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync({ administrator: start, loginId: start.loginId, ...value });
        onSaved();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        <p className="text-muted-foreground">{t('editText')}</p>
        <form.Fields canWrite>
          <form.AppField name="displayName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
          <form.AppField name="active">{(field) => <field.CheckInput label={system('ACTIVE')} />}</form.AppField>
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
