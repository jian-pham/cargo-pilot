'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import type { MadeLink } from '@/common/components/account/OneTimeLink';
import { FailureNotice, SaveFailure } from '@/common/components/feedback/SaveFailure';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import { required, someChosen } from '@/common/form/validators';
import { useOfficeChoices, useRoleChoices } from '../hooks';
import type { User } from '../types';
import { useUserForm } from '../useUserForm';

/** `link` comes once, with a new user. */
type Props = {
  user: User | null; canWrite: boolean; onSaved: (user: User, link?: MadeLink) => void; onCancel?: () => void;
  /** Starts over from what the backend holds now, when somebody else was faster. */
  onReload?: () => void;
};

export function UserForm({ user, canWrite, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('user');
  const common = useTranslations('common');
  const { start, form, refusal, confirm } = useUserForm(user, onSaved);
  const [office, searchOffice] = useState('');
  const offices = useOfficeChoices(office).data?.data.filter(({ active }) => active) ?? [];
  const roles = useRoleChoices();
  return (
    <form.AppForm>
      <form.Frame refusal={refusal} confirm={confirm} className="grid gap-4">
        {!canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
        <form.Fields canWrite={canWrite}>
          <form.AppField name="loginId" validators={{ onSubmit: required }}>
            {(field) => <field.TextInput label={t('loginId')} maxLength={50} autoComplete="off" disabled={!!start} />}
          </form.AppField>
          <form.AppField name="displayName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('displayName')} maxLength={100} />}</form.AppField>
          <form.AppField name="email" validators={{ onSubmit: ({ value, fieldApi }) => (fieldApi.form.getFieldValue('active') ? required({ value }) : undefined) }}>
            {(field) => <field.TextInput label={t('email')} maxLength={200} autoComplete="off" />}
          </form.AppField>
          <form.AppField name="language">{(field) => <field.SelectInput label={common('language')} options={LANGUAGE_OPTIONS} disabled={!canWrite} />}</form.AppField>
          <form.AppField name="office" validators={{ onSubmit: required }}>
            {(field) => (
              <field.ComboInput label={t('office')} disabled={!canWrite} onSearch={searchOffice} options={offices.map(({ code, name }) => ({ value: code, label: name }))}
                selected={start ? { value: start.office.code, label: start.office.name } : undefined} />
            )}
          </form.AppField>
          <form.AppField name="roles" validators={{ onSubmit: someChosen }}>
            {(field) => (
              <field.CheckListInput label={t('roles')} disabled={!canWrite}
                options={(roles.data?.data ?? start?.roles ?? []).map(({ code, name }) => ({ value: code, label: name }))} />
            )}
          </form.AppField>
          {start && <form.AppField name="active">{(field) => <field.CheckInput label={t('active')} disabled={!canWrite} />}</form.AppField>}
        </form.Fields>
        {roles.isError && <FailureNotice error={roles.error} />}
        {refusal && <SaveFailure error={refusal} onReload={onReload} />}
        <form.Buttons canWrite={canWrite} onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
