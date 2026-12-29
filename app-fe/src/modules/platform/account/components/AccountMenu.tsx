'use client';
import { Building2Icon, ChevronDownIcon, LogOutIcon, MapPinIcon, SettingsIcon, UserPlusIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { signOutAll } from '@/common/auth/accounts';
import { AccountAvatar } from '@/common/components/account/AccountAvatar';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { PreferenceMenus } from '@/common/components/preferences/PreferenceMenus';
import type { Theme } from '@/common/components/preferences/theme';
import { formatAddress, parseLanguage } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import { anyUnsaved, useUnsaved } from '@/common/navigation/unsaved';
import { Button } from '@/common/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/common/ui/dropdown-menu';
import type { AppContext } from '../../types';
import { useKeepAnimations } from '../../hooks';
import { useAccounts } from '../hooks';
import { AccountItem } from './AccountItem';

async function signOut() {
  // Already agreed to: the browser need not ask once more.
  useUnsaved.setState({ forms: {} });
  await signOutAll();
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the data of the signed-out accounts
  location.assign('/login');
}

export function AccountMenu({ slot, theme, user }: { slot: number; theme: Theme; user: AppContext }) {
  const t = useTranslations('shell');
  const tabs = useTranslations('tabs');
  const locale = useLocale();
  const [asking, setAsking] = useState(false);
  const others = useAccounts().filter((a) => a.slot !== slot && a.refreshToken);

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="lg" className="min-w-0 shrink" data-testid="account-menu" />}>
        <AccountAvatar name={user.displayName} size="sm" />
        <span className="truncate">{user.displayName} · {user.tenant}</span>
        <ChevronDownIcon aria-hidden className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="py-2 text-foreground"><AccountItem account={user} /></DropdownMenuLabel>
          <DropdownMenuLabel className="grid gap-1 pt-0 pb-2 font-normal" data-testid="account-place">
            <span className="flex items-center gap-2"><Building2Icon aria-hidden className="size-4" />{t('company', { name: user.tenantName })}</span>
            <span className="flex items-center gap-2"><MapPinIcon aria-hidden className="size-4" />{t('office', { name: user.office.name })}</span>
          </DropdownMenuLabel>
          <DropdownMenuItem data-testid="action-profile" render={<AppLink href="PROFILE" />}><SettingsIcon aria-hidden />{t('profile')}</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {/* Links, not calls: changing account must be a full page load, so no data crosses over (ADR 0003). */}
          {others.map((a) => (
            <DropdownMenuItem key={a.slot} render={<a href={formatAddress({ account: a.slot, language: parseLanguage(locale) })} />}><AccountItem account={a} /></DropdownMenuItem>
          ))}
          <DropdownMenuItem render={<a href="/login?add=1" />}><UserPlusIcon aria-hidden />{t('addAccount')}</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <PreferenceMenus theme={theme} animations={{ on: user.animations, keep: useKeepAnimations() }} />
        <DropdownMenuSeparator />
        <DropdownMenuItem data-testid="action-sign-out" onClick={() => (anyUnsaved() ? setAsking(true) : void signOut())}><LogOutIcon aria-hidden />{t('signOutAll')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <ConfirmDialog open={asking} title={tabs('signOutTitle')} text={tabs('signOutText')} action={tabs('signOutAnyway')} onCancel={() => setAsking(false)} onConfirm={() => void signOut()} />
    </>
  );
}
