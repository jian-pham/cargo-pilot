'use client';
import { Columns3Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/common/ui/button';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/common/ui/dropdown-menu';
import type { Settings } from './types';

type Props = { settings: Settings; headers: Map<string, string>; onShow: (name: string, shown: boolean) => void; onForget: () => void };

/** Which columns a user sees. Their order and width are changed in the grid itself. */
export function ColumnMenu({ settings, headers, onShow, onForget }: Props) {
  const t = useTranslations('common');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" data-testid="action-columns" />}><Columns3Icon aria-hidden />{t('columns')}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto">
        {settings.columns.filter(({ name }) => headers.has(name)).map(({ name, hidden, fixed }) => (
          <DropdownMenuCheckboxItem key={name} checked={!hidden} disabled={fixed} onCheckedChange={(shown) => onShow(name, shown)}>
            {headers.get(name)}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!settings.ownColumns} onClick={onForget}>{t('companyColumns')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
