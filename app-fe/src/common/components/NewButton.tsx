'use client';
import { PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';

/** "New" above a list, also with Alt+N. */
export function NewButton({ onClick }: { onClick: () => void }) {
  const name = useTranslations('common')('new');
  useShortcuts([{ keys: 'alt+n', name, run: onClick }]);
  return <Button data-testid="action-new" onClick={onClick}><PlusIcon aria-hidden />{name}</Button>;
}
