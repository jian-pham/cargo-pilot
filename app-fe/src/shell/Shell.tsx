'use client';
import { useQuery } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useState } from 'react';
import { type Account, listAccounts, signOutAll } from '@/common/auth/accounts';
import { api } from '@/common/api/client';
import { contextQuery } from '@/modules/platform/queries';
import { cn } from '@/common/ui/cn';
import { LocaleSwitch } from '@/common/ui/LocaleSwitch';
import { AppLink, SlotProvider } from '@/common/navigation/links';
import { TabHost } from './TabHost';
import { Button } from '@/common/ui/button';

export function Shell({ slot, children }: { slot: number; children: ReactNode }) {
  const t = useTranslations();
  const path = usePathname().replace(/^\/u\/\d/, '') || '/';
  const { data, isError, refetch } = useQuery(contextQuery(api));
  const context = data?.data;

  return (
    <SlotProvider value={slot}>
      <div className="grid h-screen grid-cols-[13rem_1fr] grid-rows-[3.5rem_1fr]">
        <header className="col-span-2 flex items-center justify-between border-b border-line px-4">
          <strong className="text-lg text-brand">{t('app.name')}</strong>
          <div className="flex items-center gap-2">
            <LocaleSwitch />
            {context && <AccountMenu slot={slot} name={context.displayName} tenant={context.tenant} />}
          </div>
        </header>
        <nav className="border-r border-line bg-surface p-2">
          {[{ code: 'HOME', path: '/', name: t('shell.home') }, ...(context?.programs ?? [])].map((p) => (
            <AppLink key={p.code} href={p.path} aria-current={p.path === path ? 'page' : undefined}
              className={cn('block rounded-md px-3 py-2 hover:bg-line/60', p.path === path && 'bg-line/60 font-medium')}>
              {p.name}
            </AppLink>
          ))}
        </nav>
        <main className="flex min-h-0 min-w-0 flex-col">
          {children}
          {context ? <TabHost context={context} path={path} />
            : isError ? <div role="alert" className="p-6">{t('errors.unknown')} <Button variant="outline" onClick={() => refetch()}>{t('common.retry')}</Button></div>
              : <p className="p-6 text-muted">{t('common.loading')}</p>}
        </main>
      </div>
    </SlotProvider>
  );
}

function AccountMenu({ slot, name, tenant }: { slot: number; name: string; tenant: string }) {
  const t = useTranslations('shell');
  const [others, setOthers] = useState<Account[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage can only be read after hydration
  useEffect(() => setOthers(listAccounts().filter((a) => a.slot !== slot && a.refreshToken)), [slot]);
  const item = 'block w-full px-3 py-2 text-left hover:bg-surface';
  return (
    <details className="relative">
      <summary className="flex h-9 cursor-pointer items-center rounded-md px-3 hover:bg-surface">{name} · {tenant}</summary>
      <div className="absolute right-0 z-10 mt-1 w-64 rounded-md border border-line bg-white py-1 shadow-lg">
        {/* Plain links: changing account must be a full page load, so no data crosses over. */}
        {others.map((a) => <a key={a.slot} href={`/u/${a.slot}`} className={item}>{a.displayName} · {a.tenant}</a>)}
        <a href="/login?add=1" className={item}>{t('addAccount')}</a>
        {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the data of the signed-out accounts */}
        <button type="button" className={item} onClick={async () => { await signOutAll(); location.assign('/login'); }}>{t('signOutAll')}</button>
      </div>
    </details>
  );
}
