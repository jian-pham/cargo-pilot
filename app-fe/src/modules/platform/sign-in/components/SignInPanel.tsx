'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Account } from '@/common/auth/accounts';
import { StateHeader } from '@/common/components/feedback/StatePage';
import { formatAddress, parseAddress } from '@/common/navigation/address';
import { AccountChooser } from '../../account/components/AccountChooser';
import { useAccounts } from '../../account/hooks';
import { SignInForm } from './SignInForm';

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
