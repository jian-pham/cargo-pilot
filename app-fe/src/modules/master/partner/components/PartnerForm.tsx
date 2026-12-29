'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { FormSettings } from '@/common/settings/FormSettings';
import type { FieldSettings } from '@/common/settings/fields';
import { useSavePartner } from '../hooks';
import type { Partner, PartnerInput } from '../types';

/** The limits are those of the backend. */
const FIELDS = [
  { name: 'code', maxLength: 20, upperCase: true, required: true },
  { name: 'name', maxLength: 200, upperCase: false, required: true },
  { name: 'partnerGroup', maxLength: 20, upperCase: true, required: false },
  { name: 'taxId', maxLength: 30, upperCase: false, required: false },
  { name: 'address', maxLength: 500, upperCase: false, required: false },
  { name: 'email', maxLength: 200, upperCase: false, required: false },
] as const;

const valuesOf = (partner: Partner | null) => ({
  code: partner?.code ?? '', name: partner?.name ?? '', partnerGroup: partner?.partnerGroup ?? '', taxId: partner?.taxId ?? '', address: partner?.address ?? '', email: partner?.email ?? '',
  active: partner?.active ?? true,
});
const inputOf = (value: ReturnType<typeof valuesOf>, version: number): PartnerInput => ({
  ...value, partnerGroup: value.partnerGroup || null, taxId: value.taxId || null, address: value.address || null, email: value.email || null, version,
});

/** `onReload` starts over from what the backend holds now, when somebody else was faster. */
type Props = { partner: Partner | null; canWrite: boolean; onSaved: (partner: Partner) => void; onReload?: () => void; onCancel?: () => void };

export const PartnerForm = (props: Props) => <FormSettings place="MDM_CMP_PTN">{(fields) => <PartnerFields {...props} fields={fields} />}</FormSettings>;
/** To set up the fields. It saves nothing. */
export const NewPartner = () => <PartnerForm partner={null} canWrite onSaved={() => {}} />;

function PartnerFields({ partner, canWrite, fields, onSaved, onReload, onCancel }: Props & { fields: FieldSettings }) {
  const t = useTranslations();
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(partner);
  const save = useSavePartner(start?.id ?? null);
  const form = useAppForm({
    defaultValues: valuesOf(start),
    onSubmit: async ({ value }) => {
      try {
        onSaved((await save.mutateAsync(inputOf(value, start?.version ?? 0))).data);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        {!canWrite && <Notice tone="info">{t('common.readOnly')}</Notice>}
        <form.Fields canWrite={canWrite}>
          {FIELDS.filter((one) => !fields.hidden(one.name)).map((one) => (
            <form.AppField key={one.name} name={one.name} validators={one.required || fields.required(one.name) ? { onSubmit: required } : undefined}>
              {(field) => (one.name === 'partnerGroup'
                ? <field.ChoiceInput label={t('partner.partnerGroup')} choices={fields.choices('partnerGroup')} saved={start?.partnerGroup} disabled={!canWrite} />
                : <field.TextInput label={t(`partner.${one.name}`)} maxLength={one.maxLength} upperCase={one.upperCase} />)}
            </form.AppField>
          ))}
          <form.AppField name="active">{(field) => <field.CheckInput label={t('partner.active')} disabled={!canWrite} />}</form.AppField>
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} notDrawn={FIELDS.filter((one) => fields.hidden(one.name)).map(({ name }) => ({ name, label: t(`partner.${name}`) }))} onReload={onReload} />}
        <form.Buttons canWrite={canWrite} onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
