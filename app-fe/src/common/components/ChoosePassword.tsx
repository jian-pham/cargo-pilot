'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { useAppForm } from '@/common/form';
import { newPassword } from '@/common/form/validators';
import { Notice } from './Notice';
import { useHydrated } from './useHydrated';

/** `send` spends the token and throws an ApiFailure when it is refused. `signIn` is where to go afterwards. */
type Props = { send: (token: string, password: string) => Promise<unknown>; signIn: string };

const tokenOf = () => location.hash.slice(1);

/** The page that a link opens. The token is after `#`, so it never reached a server; it leaves the address bar once it is read. */
export function ChoosePassword(props: Props) {
  return useHydrated() ? <WithToken {...props} /> : null;
}

function WithToken({ send, signIn }: Props) {
  const t = useTranslations('password');
  const [token, setToken] = useState(tokenOf);
  useEffect(() => {
    const clear = () => { if (tokenOf()) history.replaceState(null, '', location.pathname + location.search); };
    // Another link opened in the same browser tab changes only the part after `#`, which loads nothing.
    const read = () => { if (tokenOf()) setToken(tokenOf()); clear(); };
    clear();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      {token ? <PasswordForm key={token} signIn={signIn} send={(password) => send(token, password)} /> : <Notice tone="error">{t('noToken')}</Notice>}
    </div>
  );
}

function PasswordForm({ send, signIn }: { send: (password: string) => Promise<unknown>; signIn: string }) {
  const t = useTranslations('password');
  const errorText = useErrorText();
  const [refusal, setRefusal] = useState<unknown>(null);
  const [done, setDone] = useState(false);
  const form = useAppForm({
    defaultValues: { password: '', repeated: '' },
    onSubmit: async ({ value }) => {
      setRefusal(null);
      try {
        await send(value.password);
        setDone(true);
      } catch (error) {
        setRefusal(error);
      }
    },
  });
  if (done) {
    return (
      <>
        <Notice tone="success">{t('done')}</Notice>
        <Link href={signIn} data-testid="link-sign-in" className="text-primary hover:underline">{t('signIn')}</Link>
      </>
    );
  }
  return (
    <form.AppForm>
      <form.Frame confirm={false} method="post" refusal={refusal} className="grid gap-4">
        <p className="text-muted-foreground">{t('rule')}</p>
        {refusal !== null && <Notice tone="error">{errorText.message(refusal)}</Notice>}
        <form.AppField name="password" validators={{ onSubmit: newPassword }}>
          {(field) => <field.TextInput label={t('password')} type="password" autoComplete="new-password" autoFocus />}
        </form.AppField>
        <form.AppField name="repeated" validators={{ onSubmit: ({ value, fieldApi }) => (value === fieldApi.form.getFieldValue('password') ? undefined : 'passwordMismatch') }}>
          {(field) => <field.TextInput label={t('repeated')} type="password" autoComplete="new-password" />}
        </form.AppField>
        <form.SubmitButton size="lg">{t('submit')}</form.SubmitButton>
      </form.Frame>
    </form.AppForm>
  );
}
