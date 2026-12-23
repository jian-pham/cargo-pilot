'use client';
import { ChevronDownIcon, LogOutIcon, UserPlusIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { signOutAll } from '@/common/auth/accounts';
import { AccountAvatar } from '@/common/components/AccountAvatar';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { PreferenceMenus } from '@/common/components/PreferenceMenus';
import type { Theme } from '@/common/components/theme';
import { formatAddress, parseLanguage } from '@/common/navigation/address';
import { anyUnsaved, useUnsaved } from '@/common/navigation/unsaved';
import { Button } from '@/common/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/common/ui/dropdown-menu';
import type { AppContext } from '../../types';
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
  const locale = useLocale();
  const [asking, setAsking] = useState(false);
  const others = useAccounts().filter((a) => a.slot !== slot && a.refreshToken);

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="lg" data-testid="account-menu" />}>
        <AccountAvatar name={user.displayName} size="sm" />
        {user.displayName} · {user.tenant}
        <ChevronDownIcon aria-hidden className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="py-2 text-foreground"><AccountItem account={user} /></DropdownMenuLabel>
          {/* Links, not calls: changing account must be a full page load, so no data crosses over (ADR 0003). */}
          {others.map((a) => (
            <DropdownMenuItem key={a.slot} render={<a href={formatAddress({ account: a.slot, language: parseLanguage(locale) })} />}><AccountItem account={a} /></DropdownMenuItem>
          ))}
          <DropdownMenuItem render={<a href="/login?add=1" />}><UserPlusIcon aria-hidden />{t('addAccount')}</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <PreferenceMenus theme={theme} />
        <DropdownMenuSeparator />
        <DropdownMenuItem data-testid="action-sign-out" onClick={() => (anyUnsaved() ? setAsking(true) : void signOut())}><LogOutIcon aria-hidden />{t('signOutAll')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <ConfirmDialog open={asking} title={t('signOutTitle')} text={t('signOutText')} action={t('signOutAnyway')} onCancel={() => setAsking(false)} onConfirm={() => void signOut()} />
    </>
  );
}
