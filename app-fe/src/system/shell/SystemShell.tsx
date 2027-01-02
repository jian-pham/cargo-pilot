'use client';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useInsertionEffect, useState } from 'react';
import { useKeepOwn } from '@/common/api/useKeepOwn';
import { BrandMark } from '@/common/art/SignInArt';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { SessionEnded } from '@/common/components/account/SessionEnded';
import { NoAnimations } from '@/common/components/preferences/NoAnimations';
import type { Theme } from '@/common/components/preferences/theme';
import { reportAs } from '@/common/failures/report';
import { parseSystem } from '@/common/navigation/address';
import { SiteProvider } from '@/common/navigation/links';
import { anyUnsaved, useAskBeforeLeaving, useUnsaved } from '@/common/navigation/unsaved';
import type { Action, OwnKeys } from '@/common/shortcuts/actions';
import { ShortcutHelp } from '@/common/shortcuts/ShortcutHelp';
import { signIn, signOut, systemApi } from '../session/client';
import { CONTEXT, useSystemUser } from './context';
import { NotLoaded } from './Failures';
import { isPage } from './pages';
import { SystemAccountMenu } from './SystemAccountMenu';
import { SystemMenuBar } from './SystemMenuBar';
import { SystemTabs } from './SystemTabs';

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
  const texts = useTranslations('tabs');
  const { page } = parseSystem(usePathname());
  const query = useSearchParams().toString();
  const search = query && `?${query}`;
  const [asking, setAsking] = useState(false);
  const { data, error, refetch } = useSystemUser();
  const keep = useKeepOwn(CONTEXT, 'shortcuts', (body: { shortcuts: OwnKeys }) => systemApi.put('/shortcuts', body));
  const keepAnimations = useKeepOwn(CONTEXT, 'animations', (body: { animations: boolean }) => systemApi.put('/animations', body));
  const user = data?.data;
  const loginId = user?.loginId;
  // Before the first drawing is done: a screen that crashes in it is reported at once.
  useInsertionEffect(() => { if (loginId) reportAs({ user: loginId }); }, [loginId]);
  return (
    <SiteProvider value="system">
    {user?.animations === false && <NoAnimations />}
    <div className="grid h-screen grid-cols-[auto_1fr] grid-rows-[3rem_1fr]">
      <header className="col-span-2 flex items-center justify-between gap-2 border-b border-border px-4">
        <strong className="flex min-w-0 items-center gap-2 text-base font-semibold"><BrandMark /><span className="truncate">{t('name')}</span></strong>
        {user && <SystemAccountMenu user={user} theme={theme} keepAnimations={keepAnimations} onSignOut={() => (anyUnsaved() ? setAsking(true) : leave())} />}
      </header>
      <SystemMenuBar wide={wideMenu} page={page} search={search} />
      <main className="flex min-h-0 min-w-0 flex-col">
        {/* `children` is only the "does not exist" page of an unknown address. It must go when the user moves on without a page load. */}
        {user ? <SystemTabs loginId={user.loginId} path={page} search={search} missing={!isPage(page) && children} />
          : <NotLoaded error={error} onRetry={refetch} />}
      </main>
      <ShortcutHelp own={user?.shortcuts} keep={keep} actions={ACTIONS} />
      {loginId && <SessionEnded loginId={loginId} wrong={t('badCredentials')} signIn={(password) => signIn(loginId, password)} />}
      <Toaster />
    </div>
    <ConfirmDialog open={asking} title={texts('signOutTitle')} text={texts('signOutText')} action={texts('signOutAnyway')} onCancel={() => setAsking(false)} onConfirm={leave} />
    </SiteProvider>
  );
}
