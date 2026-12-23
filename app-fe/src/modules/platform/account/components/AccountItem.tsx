import { Avatar, AvatarFallback } from '@/common/ui/avatar';

/** The first letters of the first and the last word. */
function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const ends = words.length > 1 ? [words[0], words.at(-1)] : words;
  return ends.map((word) => Array.from(word ?? '')[0] ?? '').join('').toUpperCase();
}

/** The name is always written beside it, so a screen reader skips it. */
export function AccountAvatar({ name, active = true, size }: { name: string; active?: boolean; size?: 'sm' | 'default' }) {
  return (
    <Avatar size={size} aria-hidden>
      <AvatarFallback className={active ? 'bg-primary text-xs font-semibold text-primary-foreground' : 'text-xs font-semibold'}>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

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
