import { useTranslations } from 'next-intl';
import { showDate } from '@/common/form/date';
import type { Backup } from './types';

/** What a backup is called: "Week from 14/12/2026", or "Month 11/2026". */
export function usePeriod() {
  const t = useTranslations('option');
  return ({ kind, period }: Pick<Backup, 'kind' | 'period'>) => {
    const day = showDate(period);
    return kind === 'WEEK' ? t('week', { day }) : t('month', { month: day.slice(3) });
  };
}
