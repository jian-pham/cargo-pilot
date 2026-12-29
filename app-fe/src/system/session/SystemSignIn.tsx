'use client';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useHydrated } from '@/common/components/useHydrated';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { isSystem, parseSystem } from '@/common/navigation/address';
import { signIn } from './client';

/** Only a page for system administrators, so a crafted link cannot send anyone elsewhere. */
function pageOf(redirect: string) {
  const url = URL.canParse(redirect, location.origin) ? new URL(redirect, location.origin) : null;
  return url?.origin === location.origin && isSystem(url.pathname) && parseSystem(url.pathname).page !== 'login' ? url.pathname + url.search : '/system';
}

export function SystemSignIn({ redirect }: { redirect: string }) {
  const t = useTranslations('login');
  const system = useTranslations('system');
  const password = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const ready = useHydrated();
  const form = useAppForm({
    defaultValues: { loginId: '', password: '' },
    onSubmit: async ({ value }) => {
      setError(null);
      setFailure(null);
      try {
        if (await signIn(value.loginId.trim(), value.password)) {
          location.assign(pageOf(redirect));
          // The page is being left: the button stays off until it is gone.
          return await new Promise<never>(() => {});
        }
        setError(system('badCredentials'));
        password.current?.select();
      } catch (caught) {
        setFailure(caught);
      }
    },
  });
  return (
    <form.AppForm>
      <form.Frame confirm={false} method="post" className="grid gap-4">
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        {error && <Notice tone="error">{error}</Notice>}
        {failure !== null && <FailureNotice error={failure} />}
        <form.AppField name="loginId" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('loginId')} autoComplete="username" autoFocus />}</form.AppField>
        <form.AppField name="password" validators={{ onSubmit: required }}>
          {(field) => <field.TextInput ref={password} label={t('password')} type="password" autoComplete="current-password" />}
        </form.AppField>
        <form.SubmitButton size="lg" disabled={!ready}>{t('submit')}</form.SubmitButton>
      </form.Frame>
    </form.AppForm>
  );
}
