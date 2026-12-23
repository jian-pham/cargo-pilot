'use client';
import { usePathname, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useState } from 'react';
import { type Account, listAccounts, signOutAll } from '@/common/auth/accounts';
import { useAppContext } from '@/modules/platform/hooks';
import { cn } from '@/common/ui/cn';
import type { Theme } from '@/common/ui/theme';
import { ThemeSwitch } from '@/common/ui/ThemeSwitch';
import { LocaleSwitch } from '@/common/ui/LocaleSwitch';
import { AppLink, SlotProvider } from '@/common/navigation/links';
import { formatAddress, parseAddress, parseLanguage } from '@/common/navigation/address';
import { useTabs } from '@/common/navigation/tabs';
import { matchRoute } from './routes';
import { TabHost } from './TabHost';
import { Button } from '@/common/ui/button';

export function Shell({ slot, theme, children }: { slot: number; theme: Theme; children: ReactNode }) {
  const t = useTranslations();
  const path = parseAddress(usePathname()).tab;
  const query = useSearchParams().toString();
  const { tabs } = useTabs();
  // The menu leads back to an open tab as it was left.
  const target = (code: string) => code + (tabs.find((tab) => tab.path === code)?.search ?? '');
  const { data, isError, refetch } = useAppContext();
  const context = data?.data;

  return (
    <SlotProvider value={slot}>
      <div className="grid h-screen grid-cols-[13rem_1fr] grid-rows-[3.5rem_1fr]">
        <header className="col-span-2 flex items-center justify-between border-b border-border px-4">
          <strong className="text-lg text-primary">{t('app.name')}</strong>
          <div className="flex items-center gap-2">
            <LocaleSwitch />
            <ThemeSwitch initial={theme} />
            {context && <AccountMenu slot={slot} name={context.displayName} tenant={context.tenant} />}
          </div>
        </header>
        <nav className="border-r border-border bg-sunken p-2">
          {[{ code: '', name: t('shell.home') }, ...(context?.programs ?? [])].map((p) => (
            <AppLink key={p.code} href={target(p.code)} aria-current={p.code === path ? 'page' : undefined}
              className={cn('block rounded-md px-3 py-2 hover:bg-accent', p.code === path && 'bg-accent font-medium')}>
              {p.name}
            </AppLink>
          ))}
        </nav>
        <main className="flex min-h-0 min-w-0 flex-col">
          {/* Only the "does not exist" text of an unknown address. It must go when the user moves on without a page load. */}
          {matchRoute(path) === null && children}
          {context ? <TabHost context={context} path={path} search={query && `?${query}`} />
            : isError ? <div role="alert" className="p-6">{t('errors.unknown')} <Button variant="outline" onClick={() => refetch()}>{t('common.retry')}</Button></div>
              : <p className="p-6 text-muted-foreground">{t('common.loading')}</p>}
        </main>
      </div>
    </SlotProvider>
  );
}

function AccountMenu({ slot, name, tenant }: { slot: number; name: string; tenant: string }) {
  const t = useTranslations('shell');
  const language = parseLanguage(useLocale());
  const [others, setOthers] = useState<Account[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage can only be read after hydration
  useEffect(() => setOthers(listAccounts().filter((a) => a.slot !== slot && a.refreshToken)), [slot]);
  const item = 'block w-full px-3 py-2 text-left hover:bg-sunken';
  return (
    <details className="relative">
      <summary className="flex h-9 cursor-pointer items-center rounded-md px-3 hover:bg-sunken">{name} · {tenant}</summary>
      <div className="absolute right-0 z-10 mt-1 w-64 rounded-md border border-border bg-background py-1 shadow-lg">
        {/* Plain links: changing account must be a full page load, so no data crosses over. */}
        {others.map((a) => <a key={a.slot} href={formatAddress({ account: a.slot, language })} className={item}>{a.displayName} · {a.tenant}</a>)}
        <a href="/login?add=1" className={item}>{t('addAccount')}</a>
        {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the data of the signed-out accounts */}
        <button type="button" className={item} onClick={async () => { await signOutAll(); location.assign('/login'); }}>{t('signOutAll')}</button>
      </div>
    </details>
  );
}
