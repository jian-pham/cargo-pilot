'use client';
import { useTranslations } from 'next-intl';
import { StatePage } from '@/common/components/feedback/StatePage';

/** An address that is no screen of ours, or a program whose page there is not. */
export function UnknownScreen() {
  const t = useTranslations('common');
  return <StatePage testId="screen-missing" status={404} title={t('pageMissing')} text={t('pageMissingText')} />;
}

/** A screen this user may not open. */
export function ForbiddenScreen() {
  const t = useTranslations('shell');
  return <StatePage testId="screen-forbidden" status={403} title={t('forbidden')} text={useTranslations('common')('askAdministrator')} />;
}
