'use client';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect } from 'react';
import { BrandMark } from '@/common/art/SignInArt';
import { Loading } from '@/common/components/Loading';
import { useHydrated } from '@/common/components/useHydrated';
import { Notice } from '@/common/components/Notice';
import { WarningQuestion } from '@/common/components/WarningQuestion';
import type { Theme } from '@/common/components/theme';
import { formatAddress, parseAddress, tabId, urlOfTab } from '@/common/navigation/address';
import { replaceAddress, SiteProvider } from '@/common/navigation/links';
import { UrlProvider, useKnownUrls, useTabOfUrl } from '@/common/navigation/urls';
import { useAskBeforeLeaving } from '@/common/navigation/unsaved';
import { ShortcutHelp } from '@/common/shortcuts/ShortcutHelp';
import { Button } from '@/common/ui/button';
import { AccountMenu } from '@/modules/platform/account/components/AccountMenu';
import { useAppContext, useKeepOwnShortcuts } from '@/modules/platform/hooks';
import { UnknownScreen } from './Missing';
import { isMissing, matchRoute } from './routes';
import { SideMenu } from './SideMenu';
import { TenantTabs } from './TenantTabs';

const Toaster = dynamic(() => import('@/common/ui/sonner').then((m) => m.Toaster), { ssr: false });

export function Shell({ slot, theme, wideMenu, children }: { slot: number; theme: Theme; wideMenu: boolean; children: ReactNode }) {
  const t = useTranslations();
  const url = parseAddress(usePathname()).tab;
  const query = useSearchParams().toString();
  const search = query && `?${query}`;
  useAskBeforeLeaving();
  const { data, isError, refetch } = useAppContext();
  const context = data?.data;
  const urls = useKnownUrls(context?.programs);
  const path = useTabOfUrl(url, urls);
  const route = matchRoute(path);
  const wanted = urlOfTab(path, urls);
  // An address with the code, or with a url from before, becomes the one of today.
  useEffect(() => {
    if (wanted !== url) replaceAddress(formatAddress({ ...parseAddress(location.pathname + location.search), tab: wanted }));
  }, [wanted, url]);

  return (
    <SiteProvider value={slot}><UrlProvider value={urls}>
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
            <TenantTabs context={context} path={path} search={search} missing={route === null && <UnknownScreen />} />
          )
            : isError ? (
              <div className="p-6">
                <Notice tone="error" action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('common.retry')}</Button>}>{t('errors.unknown')}</Notice>
              </div>
            ) : <Loading />}
        </main>
      </div>
      {/* The user sees that a page is missing above. Drawn here too, because only then does the server answer with 404. */}
      {context && isMissing(route, context.programs) && <div hidden>{children}</div>}
      <ShortcutHelp own={context?.shortcuts} keep={useKeepOwnShortcuts()} />
      <WarningQuestion />
      <Toaster />
    </UrlProvider></SiteProvider>
  );
}
