'use client';
import { Columns3Icon, SlidersHorizontalIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { withSetup } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { useTabPlace } from '@/common/navigation/tab-context';
import { Button } from '@/common/ui/button';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/common/ui/dropdown-menu';
import { useCanSetUp } from './setup';
import type { Arrangement } from './types';

type Props = { settings: Arrangement; headers: Map<string, string>; onShow: (name: string, shown: boolean) => void; onForget: () => void };

/** Which columns a user sees. Their order and width are changed in the grid itself. While the company decides, nothing but the way to set up the screen works. */
export function ColumnMenu({ settings, headers, onShow, onForget }: Props) {
  const t = useTranslations('common');
  const nav = useNavigate();
  const tab = useTabPlace();
  const canSetUp = useCanSetUp()(tab?.screen ?? '');
  const locked = settings.columnsLocked;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" data-testid="action-columns" />}><Columns3Icon aria-hidden />{t('columns')}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto">
        {locked && <p className="max-w-64 px-1.5 py-1 text-xs text-muted-foreground">{t('columnsLocked')}</p>}
        {settings.columns.filter(({ name }) => headers.has(name)).map(({ name, hidden, fixed }) => (
          <DropdownMenuCheckboxItem key={name} checked={!hidden} disabled={fixed || locked} onCheckedChange={(shown) => onShow(name, shown)}>
            {headers.get(name)}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!settings.ownColumns || locked} onClick={onForget}>{t('companyColumns')}</DropdownMenuItem>
        {tab && canSetUp && (
          <DropdownMenuItem data-testid="action-set-up" onClick={() => nav.push(tab.path + withSetup(tab.search, true))}><SlidersHorizontalIcon aria-hidden />{t('setUpScreen')}</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
