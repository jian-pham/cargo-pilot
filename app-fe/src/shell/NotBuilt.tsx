'use client';
import { useTranslations } from 'next-intl';
import { StatePage } from '@/common/components/StatePage';

/** What a program of the menu shows until its screen is made. */
export function NotBuilt() {
  const t = useTranslations('shell');
  return <StatePage testId="not-built" title={t('notBuilt')} text={t('notBuiltText')} />;
}
