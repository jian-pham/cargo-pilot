'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import type { MadeLink } from '@/common/components/OneTimeLink';
import { useAppForm } from '@/common/form';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import { required, someChosen } from '@/common/form/validators';
import { useAddUser, useChangeUser, useOfficeChoices, useRoleChoices } from './hooks';
import type { User, UserInput } from './types';

const valuesOf = (user: User | null): UserInput => ({
  loginId: user?.loginId ?? '', displayName: user?.displayName ?? '', email: user?.email ?? '', office: user?.office.code ?? '',
  roles: user?.roles.map(({ code }) => code) ?? [], language: user?.language ?? 'en', active: user?.active ?? true,
});
/** `link` comes once, with a new user. */
type Props = { user: User | null; canWrite: boolean; onSaved: (user: User, link?: MadeLink) => void; onCancel?: () => void };

export function UserForm({ user, canWrite, onSaved, onCancel }: Props) {
  const t = useTranslations('user');
  const common = useTranslations('common');
  const errorText = useErrorText();
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(user);
  const add = useAddUser();
  const change = useChangeUser();
  const refusal = start ? change.error : add.error;
  const [office, searchOffice] = useState('');
  const offices = useOfficeChoices(office).data?.data.filter(({ active }) => active) ?? [];
  const roles = useRoleChoices();
  /** Asked before somebody is made inactive. Saving waits for the answer. */
  const [question, setQuestion] = useState<{ answer: (yes: boolean) => void } | null>(null);
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };
  const form = useAppForm({
    defaultValues: valuesOf(start),
    onSubmit: async ({ value }) => {
      if (start?.active && !value.active && !(await new Promise<boolean>((resolve) => setQuestion({ answer: resolve })))) return;
      try {
        if (start) onSaved((await change.mutateAsync({ saved: start, input: value })).data);
        else {
          const { data: { user: made, ...link } } = await add.mutateAsync(value);
          onSaved(made, link);
        }
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <>
      <form.AppForm>
        <form.Frame refusal={refusal} className="grid gap-4">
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
          {roles.isError && <Notice tone="error">{errorText.message(roles.error)}</Notice>}
          {refusal && <Notice tone="error">{errorText.message(refusal)}</Notice>}
          <form.Buttons canWrite={canWrite} onCancel={onCancel} />
        </form.Frame>
      </form.AppForm>
      <ConfirmDialog open={question !== null} title={t('stopTitle', { name: start?.displayName ?? '' })} text={t('stopText')} action={t('stop')}
        onCancel={() => answer(false)} onConfirm={() => answer(true)} />
    </>
  );
}
