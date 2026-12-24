'use client';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { ChevronDownIcon, LogOutIcon } from 'lucide-react';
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
const MENU = ['tenants', 'customers', 'packages', 'administrators', 'log'] as const;

const CONTEXT = ['system', 'context'];
/** There are no tabs here, and the menu needs no search. */
const ACTIONS: Action[] = ['help.open', 'list.new', 'form.save'];

const Toaster = dynamic(() => import('@/common/ui/sonner').then((m) => m.Toaster), { ssr: false });

export function SystemShell({ theme, children }: { theme: Theme; children: ReactNode }) {
  useAskBeforeLeaving();
  return <LeaveProvider><Frame theme={theme}>{children}</Frame></LeaveProvider>;
}

function Frame({ theme, children }: { theme: Theme; children: ReactNode }) {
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
    <div className="grid h-screen grid-cols-[13rem_1fr] grid-rows-[3rem_1fr]">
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
      <nav className="overflow-y-auto border-r border-border bg-sunken p-2">
        {MENU.map((name) => {
          const selected = page === name || page.startsWith(`${name}/`);
          return (
            <PageLink key={name} href={name} data-testid={`menu-${name}`} aria-current={selected ? (page === name ? 'page' : true) : undefined}
              className={cn(`
                mb-0.5 block rounded-md px-3 py-1.5
                focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
              `,
                selected ? 'bg-selected font-medium text-selected-foreground' : `
                  text-muted-foreground
                  hover:bg-accent hover:text-foreground
                `)}>
              {t(name)}
            </PageLink>
          );
        })}
      </nav>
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
