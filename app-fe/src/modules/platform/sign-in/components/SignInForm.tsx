'use client';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { type Account, MAX_ACCOUNTS, signIn, TooManyAccounts } from '@/common/auth/accounts';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { useHydrated } from '@/common/components/useHydrated';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';
import { AccountItem } from '../../account/components/AccountItem';

type Props = { account?: Account; focus: boolean; onSubmit: () => void; onSignedIn: (slot: number) => void; onBack?: () => void };

/** `account` is the signed-out one that signs in again: only its password is asked for. */
export function SignInForm({ account, focus, onSubmit, onSignedIn, onBack }: Props) {
  const t = useTranslations('login');
  const errors = useTranslations('errors');
  const password = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  // Until then a submit would be a plain form post, password included.
  const ready = useHydrated();
  const form = useAppForm({
    defaultValues: { tenant: account?.tenant ?? '', loginId: account?.loginId ?? '', password: '' },
    onSubmit: async ({ value }) => {
      onSubmit();
      setError(null);
      setFailure(null);
      try {
        const slot = await signIn(value.tenant.trim(), value.loginId.trim(), value.password);
        if (slot !== null) {
          onSignedIn(slot);
          // The page is being left: the button stays off until it is gone.
          return await new Promise<never>(() => {});
        }
        setError(errors('badCredentials'));
        password.current?.select();
      } catch (caught) {
        if (caught instanceof TooManyAccounts) setError(errors('tooManyAccounts', { max: MAX_ACCOUNTS }));
        else setFailure(caught);
      }
    },
  });

  return (
    <form.AppForm>
      <form.Frame confirm={false} method="post" className="grid gap-4">
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        {error && <Notice tone="error">{error}</Notice>}
        {failure !== null && <FailureNotice error={failure} />}
        {account ? (
          <div className="flex rounded-md border border-border p-3">
            <AccountItem account={account} active={false} />
            {/* Out of sight but not type="hidden": a password manager needs it to find the right password. */}
            <Input name="loginId" value={account.loginId} autoComplete="username" readOnly tabIndex={-1} aria-hidden className="sr-only" />
          </div>
        ) : (
          <>
            <form.AppField name="tenant" validators={{ onSubmit: required }}>
              {(field) => <field.TextInput label={t('tenant')} autoComplete="organization" autoFocus={focus} />}
            </form.AppField>
            <form.AppField name="loginId" validators={{ onSubmit: required }}>
              {(field) => <field.TextInput label={t('loginId')} autoComplete="username" />}
            </form.AppField>
          </>
        )}
        <form.AppField name="password" validators={{ onSubmit: required }}>
          {(field) => <field.TextInput ref={password} label={t('password')} type="password" autoComplete="current-password" autoFocus={!!account} />}
        </form.AppField>
        <form.SubmitButton size="lg" disabled={!ready}>{t('submit')}</form.SubmitButton>
        {onBack && <Button variant="ghost" data-testid="action-back" onClick={onBack}>{t('backToAccounts')}</Button>}
      </form.Frame>
    </form.AppForm>
  );
}
