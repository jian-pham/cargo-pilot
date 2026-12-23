'use client';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';
import { DialogEnd, FormDialog } from './FormDialog';
import { useFirstAdministrator } from './hooks';

/** Names the first user of an active tenant. The answer is a link that is held by the open dialog only. */
export function FirstAdministrator({ code }: { code: string }) {
  const t = useTranslations('tenants');
  return (
    <FormDialog name="first-administrator" action={t('firstAdministrator')} title={t('firstAdministrator')} text={t('firstAdministratorText')}>
      {(close) => <AdministratorForm code={code} close={close} />}
    </FormDialog>
  );
}

function AdministratorForm({ code, close }: { code: string; close: () => void }) {
  const t = useTranslations('tenants');
  const system = useTranslations('system');
  const make = useFirstAdministrator(code);
  const form = useAppForm({
    defaultValues: { loginId: '', displayName: '', email: '' },
    onSubmit: async ({ value }) => { await make.mutateAsync(value).catch(() => { /* shown below the fields */ }); },
  });
  if (make.data) return <LinkOnce link={make.data.data.link} />;
  return (
    <form.AppForm>
      <form.Frame refusal={make.error} className="grid gap-4">
        <form.AppField name="loginId" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('loginId')} maxLength={50} autoComplete="off" />}</form.AppField>
        <form.AppField name="displayName" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} autoComplete="off" />}</form.AppField>
        <form.AppField name="email" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('email')} type="email" maxLength={200} autoComplete="off" />}</form.AppField>
        <DialogEnd error={make.error} onCancel={close}><form.SubmitButton>{t('makeLink')}</form.SubmitButton></DialogEnd>
      </form.Frame>
    </form.AppForm>
  );
}

function LinkOnce({ link }: { link: string }) {
  const t = useTranslations('tenants');
  const [copied, setCopied] = useState(false);
  // Without the right to use the clipboard the link can still be selected.
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});
  return (
    <div className="grid gap-4">
      <Notice tone="info">{t('linkText')}</Notice>
      <div className="flex gap-2">
        <Input readOnly autoFocus value={link} aria-label={t('link')} data-testid="password-link" onFocus={(e) => e.target.select()} />
        <Button data-testid="action-copy" onClick={() => void copy()}>{copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}{t(copied ? 'copied' : 'copy')}</Button>
      </div>
    </div>
  );
}
