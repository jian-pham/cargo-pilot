'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useSavePartner } from './hooks';
import type { Partner } from './types';

/** The limits are those of the backend. */
const FIELDS = [
  { name: 'code', maxLength: 20, upperCase: true, required: true },
  { name: 'name', maxLength: 200, upperCase: false, required: true },
  { name: 'taxId', maxLength: 30, upperCase: false, required: false },
  { name: 'address', maxLength: 500, upperCase: false, required: false },
  { name: 'email', maxLength: 200, upperCase: false, required: false },
] as const;
type Props = { partner: Partner | null; canWrite: boolean; onSaved: (partner: Partner) => void; onCancel?: () => void };

export function PartnerForm({ partner, canWrite, onSaved, onCancel }: Props) {
  const t = useTranslations();
  const errorText = useErrorText();
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(partner);
  const save = useSavePartner(start?.id ?? null);
  const form = useAppForm({
    defaultValues: {
      code: start?.code ?? '', name: start?.name ?? '', taxId: start?.taxId ?? '', address: start?.address ?? '', email: start?.email ?? '', active: start?.active ?? true,
    },
    onSubmit: async ({ value }) => {
      try {
        onSaved((await save.mutateAsync({ ...value, taxId: value.taxId || null, address: value.address || null, email: value.email || null, version: start?.version ?? 0 })).data);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        {!canWrite && <Notice tone="info">{t('common.readOnly')}</Notice>}
        <form.Fields canWrite={canWrite}>
          {FIELDS.map((one) => (
            <form.AppField key={one.name} name={one.name} validators={one.required ? { onSubmit: required } : undefined}>
              {(field) => <field.TextInput label={t(`partner.${one.name}`)} maxLength={one.maxLength} upperCase={one.upperCase} />}
            </form.AppField>
          ))}
          <form.AppField name="active">{(field) => <field.CheckInput label={t('partner.active')} disabled={!canWrite} />}</form.AppField>
        </form.Fields>
        {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
        <form.Buttons canWrite={canWrite} onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
