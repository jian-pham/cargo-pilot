'use client';
import { useTranslations } from 'next-intl';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/common/ui/empty';

/** What a program of the menu shows until its screen is made. */
export function NotBuilt() {
  const t = useTranslations('shell');
  return (
    <Empty data-testid="not-built">
      <EmptyHeader><EmptyTitle>{t('notBuilt')}</EmptyTitle><EmptyDescription>{t('notBuiltText')}</EmptyDescription></EmptyHeader>
    </Empty>
  );
}
