'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel, RecordLink } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useOfficeList } from './hooks';
import { OfficePanel } from './OfficePanel';
import type { Office } from './types';

export function OfficeList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('office');
  const nav = useNavigate();
  const search = parseListSearch(address);
  const panel = useRecordPanel('ADM_ORG_OFC', address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ADM_ORG_OFC') + withOpen(formatListSearch(next), panel.id));
  const columns: ListColumn<Office>[] = [
    { key: 'code', header: t('code'), cell: (o) => <RecordLink panel={panel} id={o.id}>{o.code}</RecordLink> },
    { key: 'name', header: t('name'), cell: (o) => o.name },
    { key: 'timeZone', header: t('timeZone'), cell: (o) => o.timeZone },
    { key: 'activeUsers', header: t('activeUsers'), cell: (o) => o.activeUsers },
    { key: 'status', header: t('status'), cell: (o) => <StatusLabel tone={o.active ? 'success' : 'neutral'}>{t(o.active ? 'active' : 'inactive')}</StatusLabel> },
  ];
  return (
    <ListWithPanel panel={panel} record={<OfficePanel panel={panel} can={can} />}>
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {can('office:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <ListTable columns={columns} query={useOfficeList(search)} rowKey={(o) => o.id} onOpen={(o) => panel.open(o.id)} onPage={(page) => setSearch({ ...search, page })} empty={t('noMatch', { q: search.q })} />
    </ListWithPanel>
  );
}
