'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { NewButton } from '@/common/components/NewButton';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName } from '@/common/navigation/address';
import { AppLink, useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { freeNewRecord } from '@/common/navigation/tabs';
import { useOfficeList } from './hooks';
import type { Office } from './types';

export function OfficeList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('office');
  const nav = useNavigate();
  const search = parseListSearch(address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ADM_ORG_OFC') + formatListSearch(next));
  const columns: ListColumn<Office>[] = [
    { key: 'code', header: t('code'), cell: (o) => <AppLink href={tabName('ADM_ORG_OFC', o.id)} className="
      font-medium text-primary
      hover:underline
    ">{o.code}</AppLink> },
    { key: 'name', header: t('name'), cell: (o) => o.name },
    { key: 'timeZone', header: t('timeZone'), cell: (o) => o.timeZone },
    { key: 'activeUsers', header: t('activeUsers'), cell: (o) => o.activeUsers },
    { key: 'status', header: t('status'), cell: (o) => <StatusLabel tone={o.active ? 'success' : 'neutral'}>{t(o.active ? 'active' : 'inactive')}</StatusLabel> },
  ];
  return (
    <div className="grid gap-4">
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {can('office:write') && <NewButton onClick={() => nav.push(freeNewRecord('ADM_ORG_OFC'))} />}
      </SearchForm>
      <ListTable columns={columns} query={useOfficeList(search)} rowKey={(o) => o.id} onPage={(page) => setSearch({ ...search, page })} empty={t('noMatch', { q: search.q })} />
    </div>
  );
}
