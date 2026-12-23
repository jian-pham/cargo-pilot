'use client';
import { cn } from 'cn';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { BrandMark } from '@/common/art/SignInArt';
import { Notice } from '@/common/components/Notice';
import type { Theme } from '@/common/components/theme';
import { parseAddress, parseTab } from '@/common/navigation/address';
import { AppLink, SlotProvider } from '@/common/navigation/links';
import { useTabs } from '@/common/navigation/tabs';
import { useAskBeforeLeaving } from '@/common/navigation/unsaved';
import { Button } from '@/common/ui/button';
import { AccountMenu } from '@/modules/platform/account/components/AccountMenu';
import { useAppContext } from '@/modules/platform/hooks';
import { matchRoute } from './routes';
import { TabHost } from './TabHost';

const Toaster = dynamic(() => import('@/common/ui/sonner').then((m) => m.Toaster), { ssr: false });

export function Shell({ slot, theme, children }: { slot: number; theme: Theme; children: ReactNode }) {
  const t = useTranslations();
  const path = parseAddress(usePathname()).tab;
  const query = useSearchParams().toString();
  const { tabs } = useTabs();
  // The menu leads back to an open tab as it was left.
  const target = (code: string) => code + (tabs.find((tab) => tab.path === code)?.search ?? '');
  useAskBeforeLeaving();
  const { data, isError, refetch } = useAppContext();
  const context = data?.data;

  return (
    <SlotProvider value={slot}>
      <div className="grid h-screen grid-cols-[13rem_1fr] grid-rows-[3rem_1fr]">
        <header className="col-span-2 flex items-center justify-between border-b border-border px-4">
          <strong className="flex items-center gap-2 text-base font-semibold"><BrandMark />{t('app.name')}</strong>
          {context && <AccountMenu slot={slot} theme={theme} user={context} />}
        </header>
        <nav className="overflow-y-auto border-r border-border bg-sunken p-2">
          {[{ code: '', name: t('shell.home') }, ...(context?.programs ?? [])].map((p) => {
            // A record belongs to its list, so the list's entry stays marked while the record is open.
            const selected = p.code === (parseTab(path)?.code ?? '');
            return (
              <AppLink key={p.code} href={target(p.code)} data-testid={`menu-${p.code || 'HOME'}`} aria-current={p.code === path ? 'page' : selected || undefined}
                className={cn(`
                  relative mb-0.5 block rounded-md px-3 py-1.5
                  focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
                `, selected
                  ? `
                    bg-selected font-medium text-selected-foreground
                    before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:bg-current
                  `
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground')}>
                {p.name}
              </AppLink>
            );
          })}
        </nav>
        <main className="flex min-h-0 min-w-0 flex-col">
          {/* Only the "does not exist" text of an unknown address. It must go when the user moves on without a page load. */}
          {matchRoute(path) === null && children}
          {context ? <TabHost context={context} path={path} search={query && `?${query}`} />
            : isError ? (
              <div className="p-6">
                <Notice tone="error" action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('common.retry')}</Button>}>{t('errors.unknown')}</Notice>
              </div>
            ) : <p className="p-6 text-muted-foreground">{t('common.loading')}</p>}
        </main>
      </div>
      <Toaster />
    </SlotProvider>
  );
}
