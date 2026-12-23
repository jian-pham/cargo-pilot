import { UserPlusIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type Account, forgetAccount } from '@/common/auth/accounts';
import { Button } from '@/common/ui/button';
import { AccountItem } from './AccountItem';

type Props = { accounts: Account[]; focusHeading: boolean; onPick: (account: Account) => void; onAnother: () => void };

export function AccountChooser({ accounts, focusHeading, onPick, onAnother }: Props) {
  const t = useTranslations('login');
  return (
    <div className="grid gap-4">
      <h1 ref={(heading) => { if (focusHeading) heading?.focus(); }} tabIndex={-1} className="text-xl font-semibold outline-none">{t('chooseAccount')}</h1>
      <ul className="divide-y divide-border border-y border-border">
        {accounts.map((a) => (
          <li key={a.slot} className="flex items-center gap-1 py-1">
            <Button variant="ghost" data-testid={`account-${a.tenant}-${a.loginId}`} className="h-auto min-w-0 flex-1 p-2" onClick={() => onPick(a)}>
              <AccountItem account={a} active={a.refreshToken !== null} note={a.refreshToken ? undefined : t('signedOut')} />
            </Button>
            {!a.refreshToken && (
              <Button variant="ghost" size="icon" aria-label={t('remove', { name: `${a.tenant} / ${a.loginId}` })} onClick={() => forgetAccount(a.slot)}><XIcon aria-hidden /></Button>
            )}
          </li>
        ))}
      </ul>
      <Button variant="outline" size="lg" data-testid="action-another-account" onClick={onAnother}><UserPlusIcon aria-hidden />{t('useAnother')}</Button>
    </div>
  );
}
