'use client';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { BrandMark } from '@/common/art/SignInArt';
import { Loading } from '@/common/components/Loading';
import { useHydrated } from '@/common/components/useHydrated';
import { Notice } from '@/common/components/Notice';
import type { Theme } from '@/common/components/theme';
import { parseAddress, tabId } from '@/common/navigation/address';
import { SiteProvider } from '@/common/navigation/links';
import { useAskBeforeLeaving } from '@/common/navigation/unsaved';
import { ShortcutHelp } from '@/common/shortcuts/ShortcutHelp';
import { Button } from '@/common/ui/button';
import { AccountMenu } from '@/modules/platform/account/components/AccountMenu';
import { useAppContext, useKeepOwnShortcuts } from '@/modules/platform/hooks';
import { isMissing, matchRoute } from './routes';
import { SideMenu } from './SideMenu';
import { TenantTabs } from './TenantTabs';

const Toaster = dynamic(() => import('@/common/ui/sonner').then((m) => m.Toaster), { ssr: false });

export function Shell({ slot, theme, wideMenu, children }: { slot: number; theme: Theme; wideMenu: boolean; children: ReactNode }) {
  const t = useTranslations();
  const path = parseAddress(usePathname()).tab;
  const query = useSearchParams().toString();
  const search = query && `?${query}`;
  useAskBeforeLeaving();
  const { data, isError, refetch } = useAppContext();
  const context = data?.data;
  const route = matchRoute(path);

  return (
    <SiteProvider value={slot}>
      <div data-ready={useHydrated()} data-animations={context?.animations === false ? 'off' : undefined} className="
        grid h-screen grid-cols-[auto_1fr] grid-rows-[3rem_1fr]
      ">
        <header className="col-span-2 flex items-center justify-between border-b border-border px-4">
          <strong className="flex items-center gap-2 text-base font-semibold"><BrandMark />{t('app.name')}</strong>
          {context && <AccountMenu slot={slot} theme={theme} user={context} />}
        </header>
        <SideMenu programs={context?.programs ?? []} path={path} here={tabId(path, search)} initialWide={wideMenu} />
        <main className="flex min-h-0 min-w-0 flex-col">
          {context ? (
            // `children` is only the "does not exist" page of an unknown address. It must go when the user moves on without a page load.
            <TenantTabs context={context} path={path} search={search} missing={route === null && children} />
          )
            : isError ? (
              <div className="p-6">
                <Notice tone="error" action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('common.retry')}</Button>}>{t('errors.unknown')}</Notice>
              </div>
            ) : <Loading />}
        </main>
      </div>
      {/* A program without a page says so in its tab. Drawn here too, because only then does the server answer with 404. */}
      {context && route && isMissing(route, context.programs) && <div hidden>{children}</div>}
      <ShortcutHelp own={context?.shortcuts} keep={useKeepOwnShortcuts()} />
      <Toaster />
    </SiteProvider>
  );
}
