'use client';
import { useQuery } from '@tanstack/react-query';
import {
  AppWindowIcon, Building2Icon, ChevronDownIcon, HandshakeIcon, ListTreeIcon, LogOutIcon, PackageIcon, ScrollTextIcon, ShieldCheckIcon, UserCogIcon,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useMemo } from 'react';
import { useErrorText } from '@/common/api/errors';
import { BrandMark } from '@/common/art/SignInArt';
import { AccountAvatar } from '@/common/components/AccountAvatar';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { PreferenceMenus } from '@/common/components/PreferenceMenus';
import type { Theme } from '@/common/components/theme';
import { SideBar, SideBarItem } from '@/common/menu/SideBar';
import { parseSystem } from '@/common/navigation/address';
import { TabContext } from '@/common/navigation/tab-context';
import { useAskBeforeLeaving } from '@/common/navigation/unsaved';
import type { Action, OwnKeys } from '@/common/shortcuts/actions';
import { ShortcutHelp } from '@/common/shortcuts/ShortcutHelp';
import { useKeepShortcuts } from '@/common/shortcuts/useKeepShortcuts';
import { Button } from '@/common/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/common/ui/dropdown-menu';
import { signOut, systemApi } from '../session/client';
import { LeaveProvider, PageLink, useLeave } from './leave';

/** The whole menu. Each entry is a folder of src/system and of app/system/[lang]. */
const MENU = [
  ['tenants', Building2Icon], ['customers', HandshakeIcon], ['packages', PackageIcon], ['programs', AppWindowIcon], ['menu', ListTreeIcon],
  ['starting-roles', ShieldCheckIcon], ['administrators', UserCogIcon], ['log', ScrollTextIcon],
] as const;

const CONTEXT = ['system', 'context'];
/** There are no tabs here, and the menu needs no search. */
const ACTIONS: Action[] = ['help.open', 'list.new', 'form.save'];

const Toaster = dynamic(() => import('@/common/ui/sonner').then((m) => m.Toaster), { ssr: false });

type Props = { theme: Theme; wideMenu: boolean; children: ReactNode };

export function SystemShell(props: Props) {
  useAskBeforeLeaving();
  return <LeaveProvider><Frame {...props} /></LeaveProvider>;
}

function Frame({ theme, wideMenu, children }: Props) {
  const t = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const path = usePathname();
  const { leave } = useLeave();
  const { data, error, refetch } = useQuery({ queryKey: CONTEXT, queryFn: () => systemApi.get<{ loginId: string; displayName: string; shortcuts: OwnKeys }>('/context') });
  const keep = useKeepShortcuts(CONTEXT, (body) => systemApi.put('/shortcuts', body));
  // Each page is one place for unsaved text, as a tab is for tenants.
  const place = useMemo(() => ({ key: path, active: true, popups: null, screen: null }), [path]);
  const user = data?.data;
  const { page } = parseSystem(path);
  return (
    <div className="grid h-screen grid-cols-[auto_1fr] grid-rows-[3rem_1fr]">
      <header className="col-span-2 flex items-center justify-between border-b border-border px-4">
        <strong className="flex items-center gap-2 text-base font-semibold"><BrandMark />{t('name')}</strong>
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="lg" data-testid="account-menu" />}>
              <AccountAvatar name={user.displayName} size="sm" />{user.displayName}<ChevronDownIcon aria-hidden className="
                text-muted-foreground
              " />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuGroup><DropdownMenuLabel className="py-2">{user.loginId}</DropdownMenuLabel></DropdownMenuGroup>
              <DropdownMenuSeparator />
              <PreferenceMenus theme={theme} />
              <DropdownMenuSeparator />
              <DropdownMenuItem data-testid="action-sign-out" onClick={() => leave(() => void signOut())}><LogOutIcon aria-hidden />{common('signOut')}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      <SideBar initialWide={wideMenu}>
        {MENU.map(([name, Icon]) => {
          const selected = page === name || page.startsWith(`${name}/`);
          return (
            <SideBarItem key={name} name={t(name)} icon={<Icon aria-hidden />} selected={selected}
              render={(item) => <PageLink href={name} data-testid={`menu-${name}`} aria-current={selected ? (page === name ? 'page' : true) : undefined} {...item} />} />
          );
        })}
      </SideBar>
      <main className="relative min-h-0 min-w-0 overflow-auto p-6">
        {user ? <TabContext value={place}>{children}</TabContext>
          : error ? <Notice tone="error" action={<Button variant="outline" size="xs" onClick={() => refetch()}>{common('retry')}</Button>}>{errorText.message(error)}</Notice>
            : <Loading />}
      </main>
      <ShortcutHelp own={user?.shortcuts} keep={keep} actions={ACTIONS} />
      <Toaster />
    </div>
  );
}
