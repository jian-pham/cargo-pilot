'use client';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { type Account, MAX_ACCOUNTS, signIn, TooManyAccounts } from '@/common/auth/accounts';
import { Notice } from '@/common/components/Notice';
import { FailureNotice } from '@/common/components/SaveFailure';
import { StateHeader } from '@/common/components/StatePage';
import { useHydrated } from '@/common/components/useHydrated';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { formatAddress, parseAddress } from '@/common/navigation/address';
import { Button } from '@/common/ui/button';
import { Input } from '@/common/ui/input';
import { AccountChooser } from '../../account/components/AccountChooser';
import { AccountItem } from '../../account/components/AccountItem';
import { useAccounts } from '../../account/hooks';

/** `account` is the signed-out account being resumed. */
type View = { name: 'form'; account?: Account } | { name: 'chooser' };

/** `ended`: the user did not ask for this page; the session ran out in the middle of work. */
export function SignInPanel({ redirect, add, ended }: { redirect: string; add: boolean; ended: boolean }) {
  const t = useTranslations('login');
  const accounts = useAccounts();
  // null until the user chooses: then the browser's accounts decide, which the server cannot know.
  const [chosen, setChosen] = useState<View | null>(null);
  const wanted: View = chosen ?? { name: accounts.length && !add ? 'chooser' : 'form' };

  // The last account may just have been removed from the chooser.
  const view: View = wanted.name === 'chooser' && !accounts.length ? { name: 'form' } : wanted;

  // A full page load, because the account changes (ADR 0003).
  const open = (slot: number) => location.assign(formatAddress({ ...parseAddress(redirect), account: slot }));

  // A browser without accounts had no session that could end: somebody opened a link.
  const why = ended && accounts.length > 0 && (
    <div className="mb-6 flex justify-center border-b border-border pb-6 text-center text-balance">
      <StateHeader status={401} title={t('sessionEnded')} text={t('sessionEndedText')} />
    </div>
  );
  if (view.name === 'chooser') {
    return (
      <>
        {why}
        <AccountChooser
          accounts={accounts}
          focusHeading={chosen !== null}
          onPick={(a) => (a.refreshToken ? open(a.slot) : setChosen({ name: 'form', account: a }))}
          onAnother={() => setChosen({ name: 'form' })}
        />
      </>
    );
  }
  return (
    <>
      {why}
      <SignInForm
        account={view.account}
        focus={chosen !== null}
        // Signing in adds an account, which must not turn this form into the chooser on the way out.
        onSubmit={() => setChosen(view)}
        onSignedIn={open}
        onBack={accounts.length ? () => setChosen({ name: 'chooser' }) : undefined}
      />
    </>
  );
}

type FormProps = { account?: Account; focus: boolean; onSubmit: () => void; onSignedIn: (slot: number) => void; onBack?: () => void };

function SignInForm({ account, focus, onSubmit, onSignedIn, onBack }: FormProps) {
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
