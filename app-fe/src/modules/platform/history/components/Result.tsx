'use client';
import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import type { Activity } from '../types';

/** Done, or refused and why. A reason without a text here is shown by its code. */
export function Result({ activity: { errorCode } }: { activity: Activity }) {
  const t = useTranslations('history');
  if (!errorCode) return <StatusLabel tone="success">{t('done')}</StatusLabel>;
  return <StatusLabel tone="destructive">{t('refusedWhy', { reason: t.has(`reasons.${errorCode}`) ? t(`reasons.${errorCode}`) : errorCode })}</StatusLabel>;
}
