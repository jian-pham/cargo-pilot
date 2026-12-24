'use client';
import { KeyRoundIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { type MadeLink, OneTimeLink } from '@/common/components/OneTimeLink';
import { StatusLabel } from '@/common/components/StatusLabel';
import { useAppForm } from '@/common/form';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import { required, someChosen } from '@/common/form/validators';
import { parseNth } from '@/common/navigation/address';
import type { ScreenProps } from '@/common/navigation/screen';
import { useRecordTab } from '@/common/navigation/useRecordTab';
import { Button } from '@/common/ui/button';
import { Card, CardContent } from '@/common/ui/card';
import { FieldSet } from '@/common/ui/field';
import { useAppContext } from '../hooks';
import { useAddUser, useChangeUser, useOfficeChoices, usePasswordLink, useRoleChoices, useUser } from './hooks';
import type { User, UserInput } from './types';

const valuesOf = (user: User | null): UserInput => ({
  loginId: user?.loginId ?? '', displayName: user?.displayName ?? '', email: user?.email ?? '', office: user?.office.code ?? '',
  roles: user?.roles.map(({ code }) => code) ?? [], language: user?.language ?? 'en', active: user?.active ?? true,
});

export function UserForm({ id, search, tabKey, can }: ScreenProps) {
  const errorText = useErrorText();
  const { data, error } = useUser(id);
  if (error) return <Notice tone="error">{errorText.message(error)}</Notice>;
  if (id !== 'new' && !data) return <Loading />;
  return <Editor user={data?.data ?? null} nth={parseNth(search)} tabKey={tabKey} canWrite={can('user:write')} />;
}

function Editor({ user, nth, tabKey, canWrite }: { user: User | null; nth: number; tabKey: string; canWrite: boolean }) {
  const t = useTranslations('user');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const [saved, setSaved] = useState(user);
  const title = saved?.loginId ?? t('newTitle') + (nth > 1 ? ` ${nth}` : '');
  const becomes = useRecordTab('ADM_ORG_USR', tabKey, title);
  const own = useAppContext({ refetchOnMount: false }).data?.data.loginId === saved?.loginId;
  const add = useAddUser();
  const change = useChangeUser();
  const refusal = saved ? change.error : add.error;
  const [office, searchOffice] = useState('');
  const offices = useOfficeChoices(office).data?.data.filter(({ active }) => active) ?? [];
  const roles = useRoleChoices();

  const [link, setLink] = useState<{ made: MadeLink; name: string } | null>(null);
  const newLink = usePasswordLink();
  /** What is asked before it is done. Saving waits for its answer. */
  const [question, setQuestion] = useState<{ about: 'stop' | 'link'; answer: (yes: boolean) => void } | null>(null);
  const ask = (about: 'stop' | 'link') => new Promise<boolean>((resolve) => setQuestion({ about, answer: resolve }));
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };

  const form = useAppForm({
    defaultValues: valuesOf(saved),
    onSubmit: async ({ value, formApi }) => {
      if (saved?.active && !value.active && !(await ask('stop'))) return;
      try {
        let data: User;
        if (saved) ({ data } = await change.mutateAsync({ saved, input: value }));
        else {
          const { data: { user: made, ...oneTime } } = await add.mutateAsync(value);
          data = made;
          setLink({ made: oneTime, name: made.displayName });
        }
        // What was typed while the answer was on its way stays, and stays unsaved.
        if (formApi.state.values === value) formApi.reset(valuesOf(data));
        if (!saved) becomes(data.id, data.loginId);
        setSaved(data);
      } catch { /* shown below the fields */ }
    },
  });

  async function makeLink({ id, displayName }: User) {
    if (!(await ask('link'))) return;
    try {
      const { made, user: now } = await newLink.mutateAsync({ id, own });
      setLink({ made, name: displayName });
      if (now) setSaved(now);
    } catch { /* shown above the form */ }
  }

  return (
    <div className="grid max-w-3xl gap-4">
      <header>
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold">{title}</h1>
          {saved && <StatusLabel tone={saved.active ? 'success' : 'neutral'}>{t(saved.active ? 'active' : 'inactive')}</StatusLabel>}
          {saved?.active && canWrite && (
            <Button variant="outline" size="sm" className="ml-auto" data-testid="action-password-link" disabled={newLink.isPending} onClick={() => void makeLink(saved)}>
              <KeyRoundIcon aria-hidden />{t('newLink')}
            </Button>
          )}
        </div>
        {saved && <p className="mt-1 text-muted-foreground">{saved.displayName}</p>}
      </header>
      {link && <OneTimeLink {...link} onClose={() => setLink(null)} />}
      {newLink.isError && <Notice tone="error">{errorText.message(newLink.error)}</Notice>}
      {!canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
      <form.AppForm>
        <form.Frame refusal={refusal} className="grid gap-4">
          <FieldSet disabled={!canWrite} className="min-w-0">
            <Card>
              <CardContent className="grid grid-cols-2 items-start gap-4">
                <form.AppField name="loginId" validators={{ onSubmit: required }}>
                  {(field) => <field.TextInput label={t('loginId')} maxLength={50} autoComplete="off" disabled={!!saved} />}
                </form.AppField>
                <form.AppField name="displayName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('displayName')} maxLength={100} />}</form.AppField>
                <form.AppField name="email" validators={{ onSubmit: ({ value, fieldApi }) => (fieldApi.form.getFieldValue('active') ? required({ value }) : undefined) }}>
                  {(field) => <field.TextInput label={t('email')} maxLength={200} autoComplete="off" />}
                </form.AppField>
                <form.AppField name="language">{(field) => <field.SelectInput label={common('language')} options={LANGUAGE_OPTIONS} disabled={!canWrite} />}</form.AppField>
                <form.AppField name="office" validators={{ onSubmit: required }}>
                  {(field) => (
                    <field.ComboInput label={t('office')} disabled={!canWrite} onSearch={searchOffice} options={offices.map(({ code, name }) => ({ value: code, label: name }))}
                      selected={saved ? { value: saved.office.code, label: saved.office.name } : undefined} />
                  )}
                </form.AppField>
                <form.AppField name="roles" validators={{ onSubmit: someChosen }}>
                  {(field) => (
                    <field.CheckListInput label={t('roles')} className="col-span-2" disabled={!canWrite}
                      options={(roles.data?.data ?? saved?.roles ?? []).map(({ code, name }) => ({ value: code, label: name }))} />
                  )}
                </form.AppField>
                {saved && <form.AppField name="active">{(field) => <field.CheckInput label={t('active')} disabled={!canWrite} className="
                  col-span-2
                " />}</form.AppField>}
              </CardContent>
            </Card>
          </FieldSet>
          {roles.isError && <Notice tone="error">{errorText.message(roles.error)}</Notice>}
          {refusal && <Notice tone="error">{errorText.message(refusal)}</Notice>}
          {change.isSuccess && <Notice tone="success">{common('saved')}</Notice>}
          {canWrite && <form.SubmitButton className="justify-self-start">{common('save')}</form.SubmitButton>}
        </form.Frame>
      </form.AppForm>
      <ConfirmDialog open={question?.about === 'stop'} title={t('stopTitle', { name: saved?.displayName ?? '' })} text={t('stopText')} action={t('stop')}
        onCancel={() => answer(false)} onConfirm={() => answer(true)} />
      <ConfirmDialog open={question?.about === 'link'} title={t('linkTitle', { name: saved?.displayName ?? '' })} text={t(own ? 'ownLinkText' : 'linkText')} action={t('makeLink')}
        onCancel={() => answer(false)} onConfirm={() => answer(true)} />
    </div>
  );
}
