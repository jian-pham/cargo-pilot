'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useSaveCustomer } from './hooks';
import type { Customer } from './types';

/** `onReload` starts over from what the backend holds now, when somebody else was faster. */
type Props = { customer: Customer; onSaved: () => void; onReload: () => void; onCancel: () => void };

/** For a customer that is open in the panel, also when no row of the list shows it. In the list it is changed in its row, and only there a new one is added. */
export function CustomerForm({ customer, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('customers');
  const system = useTranslations('system');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(customer);
  const save = useSaveCustomer();
  const form = useAppForm({
    defaultValues: { name: start.name, contact: start.contact ?? '' },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync({ customer: start, input: { code: start.code, name: value.name, contact: value.contact || null } });
        onSaved();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        <form.Fields canWrite>
          <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</form.AppField>
          <form.AppField name="contact">{(field) => <field.TextInput label={t('contact')} maxLength={200} />}</form.AppField>
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
