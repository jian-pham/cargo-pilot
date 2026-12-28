import { useTranslations } from 'next-intl';
import { showClock } from '@/common/api/moment';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { useAppContext } from '../hooks';
import { Result } from './components/Result';
import type { Activity } from './types';
import { useProgramName } from './useProgramName';

export function useActivityColumns(): ListColumn<Activity>[] {
  const t = useTranslations('history');
  const programName = useProgramName();
  const zone = useAppContext().data?.data.office.timeZone;
  return [
    {
      key: 'at', header: zone ? `${t('at')} (${zone})` : t('at'), width: 230,
      cell: (a) => <span className="font-medium">{showClock(a.at)}</span>,
    },
    { key: 'user', header: t('user'), cell: (a) => a.userName ?? a.loginId },
    { key: 'office', header: t('office'), width: 90, cell: (a) => a.office },
    { key: 'screen', header: t('screen'), cell: (a) => programName(a.screen) },
    { key: 'action', header: t('action'), cell: (a) => t(`actions.${a.action}`) },
    { key: 'record', header: t('record'), cell: (a) => a.recordCode ?? a.recordId },
    { key: 'result', header: t('result'), width: 260, cell: (a) => <Result activity={a} /> },
  ];
}
