'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { showClock } from '@/common/api/moment';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { formatFilters, tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { Button } from '@/common/ui/button';
import { useAppContext } from '../hooks';
import { ActivityFilters } from './ActivityFilters';
import { ActivityPanel } from './ActivityPanel';
import { useActivityList } from './hooks';
import { parseActivitySearch } from './queries';
import { Result } from './Result';
import type { Activity } from './types';
import { useProgramName } from './useProgramName';

/** What the users of the company did, refused calls included. */
export function ActivityList({ search: address }: ScreenProps) {
  const t = useTranslations('history');
  const nav = useNavigate();
  const programName = useProgramName();
  const zone = useAppContext().data?.data.office.timeZone;
  const [opened, setOpened] = useState<number | null>(null);
  const search = parseActivitySearch(address);
  const setSearch = (next: typeof search) => nav.push(tabName('ADM_LOG_ACT') + formatFilters(next));
  const columns: ListColumn<Activity>[] = [
    {
      key: 'at', header: zone ? `${t('at')} (${zone})` : t('at'), width: 230,
      cell: (a) => <Button variant="link" className="h-auto p-0" data-testid={`activity-${a.id}`} onClick={() => setOpened(a.id)}>{showClock(a.at)}</Button>,
    },
    { key: 'user', header: t('user'), cell: (a) => a.userName ?? a.loginId },
    { key: 'office', header: t('office'), width: 90, cell: (a) => a.office },
    { key: 'screen', header: t('screen'), cell: (a) => programName(a.screen) },
    { key: 'action', header: t('action'), cell: (a) => t(`actions.${a.action}`) },
    { key: 'record', header: t('record'), cell: (a) => a.recordCode ?? a.recordId },
    { key: 'result', header: t('result'), width: 260, cell: (a) => <Result activity={a} /> },
  ];
  return (
    <div className="grid gap-4">
      <ActivityFilters search={search} onSearch={(filters) => setSearch({ ...filters, page: 0 })} />
      <CargoListGrid columns={columns} query={useActivityList(search)} rowKey={(a) => a.id} onPage={(page) => setSearch({ ...search, page })} empty={t('empty')} />
      <ActivityPanel id={opened} onClose={() => setOpened(null)} />
    </div>
  );
}
