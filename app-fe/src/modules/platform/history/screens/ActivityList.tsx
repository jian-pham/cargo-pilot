'use client';
import { useTranslations } from 'next-intl';
import { showClock } from '@/common/api/moment';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { formatFilters, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useAppContext } from '../../hooks';
import { ActivityFilters } from '../components/ActivityFilters';
import { ActivityPanel } from '../components/ActivityPanel';
import { useActivityList } from '../hooks';
import { parseActivitySearch } from '../queries';
import { Result } from '../components/Result';
import type { Activity } from '../types';
import { useProgramName } from '../useProgramName';

/** What the users of the company did, refused calls included. */
export function ActivityList({ search: address }: ScreenProps) {
  const t = useTranslations('history');
  const nav = useNavigate();
  const programName = useProgramName();
  const zone = useAppContext().data?.data.office.timeZone;
  const panel = useRecordPanel('ADM_LOG_ACT', address);
  const search = parseActivitySearch(address);
  const setSearch = (next: typeof search) => nav.push(tabName('ADM_LOG_ACT') + withOpen(formatFilters(next), panel.id));
  const columns: ListColumn<Activity>[] = [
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
  const actions = useRecordActions<Activity>(panel, { id: (a) => a.id });
  return (
    <ListWithPanel panel={panel} record={<ActivityPanel panel={panel} />}>
      <ActivityFilters search={search} onSearch={(filters) => setSearch({ ...search, ...filters, page: 0 })} />
      <CargoListGrid columns={columns} query={useActivityList(search)} rowKey={(a) => a.id} actions={actions} onPage={(next) => setSearch({ ...search, ...next })} empty={t('empty')} />
    </ListWithPanel>
  );
}
