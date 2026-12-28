'use client';
import { useQuery } from '@tanstack/react-query';
import {
  AppWindowIcon, Building2Icon, ChevronDownIcon, HandshakeIcon, ListTreeIcon, LogOutIcon, PackageIcon, ScrollTextIcon, ShieldCheckIcon, UserCogIcon,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useInsertionEffect, useState } from 'react';
import { useKeepOwn } from '@/common/api/useKeepOwn';
import { BrandMark } from '@/common/art/SignInArt';
import { AccountAvatar } from '@/common/components/AccountAvatar';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Loading } from '@/common/components/Loading';
import { SessionEnded } from '@/common/components/SessionEnded';
import { PreferenceMenus } from '@/common/components/PreferenceMenus';
import { reportAs } from '@/common/failures/report';
import type { Theme } from '@/common/components/theme';
import { SideBar, SideBarItem } from '@/common/menu/SideBar';
import { parseSystem, tabId } from '@/common/navigation/address';
import { AppLink, SiteProvider } from '@/common/navigation/links';
import { openTarget, useTabs } from '@/common/navigation/tabs';
import { anyUnsaved, useAskBeforeLeaving, useUnsaved } from '@/common/navigation/unsaved';
import type { Action, OwnKeys } from '@/common/shortcuts/actions';
import { ShortcutHelp } from '@/common/shortcuts/ShortcutHelp';
import { Button } from '@/common/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/common/ui/dropdown-menu';
import { signIn, signOut, systemApi } from '../session/client';
import { PageFailure } from './Failures';
import { isPage } from './pages';
import { SystemTabs } from './SystemTabs';

/** The whole menu. Each entry is a folder of src/system and a page in pages.ts. */
const MENU = [
  ['tenants', Building2Icon], ['customers', HandshakeIcon], ['packages', PackageIcon], ['programs', AppWindowIcon], ['menu', ListTreeIcon],
  ['starting-roles', ShieldCheckIcon], ['administrators', UserCogIcon], ['log', ScrollTextIcon],
] as const;

const CONTEXT = ['system', 'context'];
/** The menu needs no search. */
const ACTIONS: Action[] = ['help.open', 'tab.next', 'tab.previous', 'tab.refresh', 'tab.close', 'list.new', 'form.save'];

function leave() {
  // Already agreed to: the browser need not ask once more.
  useUnsaved.setState({ forms: {} });
  void signOut();
}

const Toaster = dynamic(() => import('@/common/ui/sonner').then((m) => m.Toaster), { ssr: false });

export function SystemShell({ theme, wideMenu, children }: { theme: Theme; wideMenu: boolean; children: ReactNode }) {
  useAskBeforeLeaving();
  const t = useTranslations('system');
  const common = useTranslations('common');
  const texts = useTranslations('tabs');
  const { page } = parseSystem(usePathname());
  const query = useSearchParams().toString();
  const search = query && `?${query}`;
  const { tabs } = useTabs();
  const [asking, setAsking] = useState(false);
  const { data, error, refetch } = useQuery({ queryKey: CONTEXT, queryFn: () => systemApi.get<{ loginId: string; displayName: string; shortcuts: OwnKeys; animations: boolean }>('/context') });
  const keep = useKeepOwn(CONTEXT, 'shortcuts', (body: { shortcuts: OwnKeys }) => systemApi.put('/shortcuts', body));
  const keepAnimations = useKeepOwn(CONTEXT, 'animations', (body: { animations: boolean }) => systemApi.put('/animations', body));
  const user = data?.data;
  const loginId = user?.loginId;
  // Before the first drawing is done: a screen that crashes in it is reported at once.
  useInsertionEffect(() => { if (loginId) reportAs({ user: loginId }); }, [loginId]);
  return (
    <SiteProvider value="system">
    <div data-animations={user?.animations === false ? 'off' : undefined} className="
      grid h-screen grid-cols-[auto_1fr] grid-rows-[3rem_1fr]
    ">
      <header className="col-span-2 flex items-center justify-between gap-2 border-b border-border px-4">
        <strong className="flex min-w-0 items-center gap-2 text-base font-semibold"><BrandMark /><span className="truncate">{t('name')}</span></strong>
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="lg" className="min-w-0 shrink" data-testid="account-menu" />}>
              <AccountAvatar name={user.displayName} size="sm" /><span className="truncate">{user.displayName}</span><ChevronDownIcon aria-hidden className="
                text-muted-foreground
              " />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuGroup><DropdownMenuLabel className="py-2">{user.loginId}</DropdownMenuLabel></DropdownMenuGroup>
              <DropdownMenuSeparator />
              <PreferenceMenus theme={theme} animations={{ on: user.animations, keep: keepAnimations }} />
              <DropdownMenuSeparator />
              <DropdownMenuItem data-testid="action-sign-out" onClick={() => (anyUnsaved() ? setAsking(true) : leave())}><LogOutIcon aria-hidden />{common('signOut')}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      <SideBar initialWide={wideMenu}>
        {MENU.map(([name, Icon]) => {
          const selected = page === name || page.startsWith(`${name}/`);
          return (
            <SideBarItem key={name} name={t(name)} icon={<Icon aria-hidden />} selected={selected}
              render={(item) => <AppLink href={openTarget(tabs, name, tabId(page, search))} data-testid={`menu-${name}`} aria-current={selected ? (page === name ? 'page' : true) : undefined} {...item} />} />
          );
        })}
      </SideBar>
      <main className="flex min-h-0 min-w-0 flex-col">
        {/* `children` is only the "does not exist" page of an unknown address. It must go when the user moves on without a page load. */}
        {user ? <SystemTabs loginId={user.loginId} path={page} search={search} missing={!isPage(page) && children} />
          : error ? <PageFailure error={error} onRetry={refetch} /> : <Loading />}
      </main>
      <ShortcutHelp own={user?.shortcuts} keep={keep} actions={ACTIONS} />
      {loginId && <SessionEnded loginId={loginId} wrong={t('badCredentials')} signIn={(password) => signIn(loginId, password)} />}
      <Toaster />
    </div>
    <ConfirmDialog open={asking} title={texts('signOutTitle')} text={texts('signOutText')} action={texts('signOutAnyway')} onCancel={() => setAsking(false)} onConfirm={leave} />
    </SiteProvider>
  );
}
