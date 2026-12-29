import { AccountAvatar } from '@/common/components/account/AccountAvatar';

type Shown = { displayName: string; tenant: string; loginId: string };

/** One account, wherever it is shown: the chooser, the menu and the sign-in form. `note` follows the login, such as "Signed out". */
export function AccountItem({ account, active, note }: { account: Shown; active?: boolean; note?: string }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3 text-left">
      <AccountAvatar name={account.displayName} active={active} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{account.displayName}</span>
        <span className="block truncate text-xs font-normal text-muted-foreground">{account.tenant} / {account.loginId}{note && ` · ${note}`}</span>
      </span>
    </span>
  );
}
