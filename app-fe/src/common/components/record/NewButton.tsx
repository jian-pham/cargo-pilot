'use client';
import { PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useShortcuts } from '@/common/shortcuts';
import { Button } from '@/common/ui/button';

/** "New" above a list, also with a shortcut. */
export function NewButton({ onClick, disabled = false }: { onClick: () => void; disabled?: boolean }) {
  const name = useTranslations('common')('new');
  useShortcuts(disabled ? {} : { 'list.new': onClick });
  return <Button data-testid="action-new" disabled={disabled} onClick={onClick}><PlusIcon aria-hidden />{name}</Button>;
}
