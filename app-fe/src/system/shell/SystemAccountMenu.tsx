'use client';
import { ChevronDownIcon, LogOutIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { AccountAvatar } from '@/common/components/account/AccountAvatar';
import { PreferenceMenus } from '@/common/components/preferences/PreferenceMenus';
import type { Theme } from '@/common/components/preferences/theme';
import { Button } from '@/common/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/common/ui/dropdown-menu';
import type { SystemUser } from './context';

type Props = { user: SystemUser; theme: Theme; keepAnimations: ComponentProps<typeof PreferenceMenus>['animations']['keep']; onSignOut: () => void };

/** Who is signed in, their preferences, and the way out. */
export function SystemAccountMenu({ user, theme, keepAnimations, onSignOut }: Props) {
  const common = useTranslations('common');
  return (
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
        <DropdownMenuItem data-testid="action-sign-out" onClick={onSignOut}><LogOutIcon aria-hidden />{common('signOut')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
