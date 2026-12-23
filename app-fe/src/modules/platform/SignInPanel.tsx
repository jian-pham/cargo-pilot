'use client';
import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useState } from 'react';
import { type Account, listAccounts, signIn } from '@/common/auth/accounts';
import { formatAddress, parseAddress } from '@/common/navigation/address';
import { Button } from '@/common/ui/button';
import { Field } from '@/common/ui/field';

export function SignInPanel({ redirect, add }: { redirect: string; add: boolean }) {
  const t = useTranslations('login');
  const errors = useTranslations('errors');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [form, setForm] = useState<{ tenant: string; loginId: string } | null>({ tenant: '', loginId: '' });
  const [error, setError] = useState<string | null>(null);
  // Not ready until hydrated: an earlier submit would be a plain form post, password included.
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    const known = listAccounts();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage can only be read after hydration
    setAccounts(known);
    if (known.length && !add) setForm(null);
    setBusy(false);
  }, [add]);

  // A full page load, because the account changes (ADR 0003).
  const open = (slot: number) => location.assign(formatAddress({ ...parseAddress(redirect), account: slot }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const slot = await signIn(String(data.get('tenant')).trim(), String(data.get('loginId')).trim(), String(data.get('password')));
      if (slot !== null) return open(slot);
      setError(errors('badCredentials'));
    } catch {
      setError(errors('unknown'));
    }
    setBusy(false);
  }

  if (!form) {
    return (
      <>
        <h1 className="mb-4 text-xl font-semibold">{t('chooseAccount')}</h1>
        <ul className="mb-4 divide-y divide-border border-y border-border">
          {accounts.map((a) => (
            <li key={a.slot}>
              <button type="button" className="w-full px-2 py-3 text-left hover:bg-sunken" onClick={() => (a.refreshToken ? open(a.slot) : setForm(a))}>
                <span className="block font-medium">{a.displayName}</span>
                <span className="text-muted-foreground">{a.tenant} / {a.loginId}{!a.refreshToken && ` · ${t('signedOut')}`}</span>
              </button>
            </li>
          ))}
        </ul>
        <Button variant="outline" className="w-full" onClick={() => setForm({ tenant: '', loginId: '' })}>{t('useAnother')}</Button>
      </>
    );
  }
  return (
    <form method="post" onSubmit={submit} className="grid gap-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <Field label={t('tenant')} name="tenant" defaultValue={form.tenant} autoComplete="organization" required />
      <Field label={t('loginId')} name="loginId" defaultValue={form.loginId} autoComplete="username" required />
      <Field label={t('password')} name="password" type="password" autoComplete="current-password" required />
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button type="submit" disabled={busy}>{t('submit')}</Button>
    </form>
  );
}
