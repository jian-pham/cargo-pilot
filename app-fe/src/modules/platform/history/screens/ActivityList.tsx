'use client';
import { useTranslations } from 'next-intl';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { formatFilters, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useActivityColumns } from '../columns';
import { ActivityFilters } from '../components/ActivityFilters';
import { ActivityPanel } from '../components/ActivityPanel';
import { useActivityList } from '../hooks';
import { parseActivitySearch } from '../queries';
import type { Activity } from '../types';

/** What the users of the company did, refused calls included. */
export function ActivityList({ search: address }: ScreenProps) {
  const t = useTranslations('history');
  const nav = useNavigate();
  const panel = useRecordPanel('ADM_LOG_ACT', address);
  const search = parseActivitySearch(address);
  const setSearch = (next: typeof search) => nav.push(tabName('ADM_LOG_ACT') + withOpen(formatFilters(next), panel.id));
  const actions = useRecordActions<Activity>(panel, { id: (a) => a.id });
  return (
    <ListWithPanel panel={panel} record={<ActivityPanel panel={panel} />}>
      <ActivityFilters search={search} onSearch={(filters) => setSearch({ ...search, ...filters, page: 0 })} />
      <CargoListGrid columns={useActivityColumns()} query={useActivityList(search)} rowKey={(a) => a.id} actions={actions} onPage={(next) => setSearch({ ...search, ...next })} empty={t('empty')} />
    </ListWithPanel>
  );
}
