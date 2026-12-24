'use client';
import { useTranslations } from 'next-intl';
import { StatePage } from '@/common/components/StatePage';

/** An address that is no screen of ours. */
export function UnknownScreen() {
  const t = useTranslations('shell');
  return <StatePage testId="screen-missing" status={404} title={t('notFound')} text={t('notFoundText')} />;
}

/** A screen this user may not open. */
export function ForbiddenScreen() {
  const t = useTranslations('shell');
  return <StatePage testId="screen-forbidden" status={403} title={t('forbidden')} text={useTranslations('common')('askAdministrator')} />;
}
