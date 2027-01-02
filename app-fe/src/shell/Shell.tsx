'use client';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useInsertionEffect } from 'react';
import { BrandMark } from '@/common/art/SignInArt';
import { Loading } from '@/common/components/feedback/Loading';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import { useHydrated } from '@/common/components/useHydrated';
import { SessionEnded } from '@/common/components/account/SessionEnded';
import { WarningQuestion } from '@/common/components/feedback/WarningQuestion';
import { NoAnimations } from '@/common/components/preferences/NoAnimations';
import type { Theme } from '@/common/components/preferences/theme';
import { signIn } from '@/common/auth/accounts';
import { reportAs } from '@/common/failures/report';
import { formatAddress, parseAddress, tabId, urlOfTab } from '@/common/navigation/address';
import { replaceAddress, SiteProvider } from '@/common/navigation/links';
import { UrlProvider, useKnownUrls, useTabOfUrl } from '@/common/navigation/urls';
import { useAskBeforeLeaving } from '@/common/navigation/unsaved';
import { ShortcutHelp } from '@/common/shortcuts/ShortcutHelp';
import { AccountMenu } from '@/modules/platform/account/components/AccountMenu';
import { useAppContext, useKeepOwnShortcuts } from '@/modules/platform/hooks';
import type { Program } from '@/modules/platform/types';
import { SideMenu } from './menu/SideMenu';
import { UnknownScreen } from './Missing';
import { isMissing, matchRoute } from './routes';
import { TenantTabs } from './TenantTabs';

const Toaster = dynamic(() => import('@/common/ui/sonner').then((m) => m.Toaster), { ssr: false });

/** What the address asks for. `programs` are those of this user, once they are known. */
function useAddress(programs: Program[] | undefined) {
  const url = parseAddress(usePathname()).tab;
  const query = useSearchParams().toString();
  const urls = useKnownUrls(programs);
  const path = useTabOfUrl(url, urls);
  const wanted = urlOfTab(path, urls);
  // An address with the code, or with a url from before, becomes the one of today.
  useEffect(() => {
    if (wanted !== url) replaceAddress(formatAddress({ ...parseAddress(location.pathname + location.search), tab: wanted }));
  }, [wanted, url]);
  return { urls, path, search: query && `?${query}` };
}

export function Shell({ slot, theme, wideMenu, children }: { slot: number; theme: Theme; wideMenu: boolean; children: ReactNode }) {
  const t = useTranslations();
  useAskBeforeLeaving();
  const { data, error, refetch } = useAppContext();
  const context = data?.data;
  const { tenant, loginId } = context ?? {};
  // Before the first drawing is done: a screen that crashes in it is reported at once.
  useInsertionEffect(() => { if (tenant && loginId) reportAs({ tenant, user: loginId }); }, [tenant, loginId]);
  const { urls, path, search } = useAddress(context?.programs);
  const route = matchRoute(path);

  return (
    <SiteProvider value={slot}><UrlProvider value={urls}>
      {context?.animations === false && <NoAnimations />}
      <div data-ready={useHydrated()} className="grid h-screen grid-cols-[auto_1fr] grid-rows-[3rem_1fr]">
        <header className="col-span-2 flex items-center justify-between gap-2 border-b border-border px-4">
          <strong className="flex min-w-0 items-center gap-2 text-base font-semibold"><BrandMark /><span className="truncate">{t('app.name')}</span></strong>
          {context && <AccountMenu slot={slot} theme={theme} user={context} />}
        </header>
        <SideMenu programs={context?.programs ?? []} path={path} here={tabId(path, search)} initialWide={wideMenu} />
        <main className="flex min-h-0 min-w-0 flex-col">
          {context ? (
            <TenantTabs context={context} path={path} search={search} missing={route === null && <UnknownScreen />} />
          )
            : error ? <ReadFailure error={error} onRetry={refetch} /> : <Loading />}
        </main>
      </div>
      {/* The user sees that a page is missing above. Drawn here too, because only then does the server answer with 404. */}
      {context && isMissing(route, context.programs) && <div hidden>{children}</div>}
      <ShortcutHelp own={context?.shortcuts} keep={useKeepOwnShortcuts()} />
      <WarningQuestion />
      {tenant && loginId && <SessionEnded loginId={loginId} wrong={t('errors.badCredentials')} signIn={async (password) => (await signIn(tenant, loginId, password)) !== null} />}
      <Toaster />
    </UrlProvider></SiteProvider>
  );
}
