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
import { usePartnerList } from './hooks';
import { PartnerPanel } from './PartnerPanel';
import type { Partner } from './types';

export function PartnerList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations();
  const nav = useNavigate();
  const search = parseListSearch(address);
  const panel = useRecordPanel('MDM_CMP_PTN', address);
  const setSearch = (next: ListSearch) => nav.push(tabName('MDM_CMP_PTN') + withOpen(formatListSearch(next), panel.id));
  const columns: ListColumn<Partner>[] = [
    { key: 'code', header: t('partner.code'), cell: (p) => <RecordLink panel={panel} id={p.id}>{p.code}</RecordLink> },
    { key: 'name', header: t('partner.name'), cell: (p) => p.name },
    { key: 'taxId', header: t('partner.taxId'), cell: (p) => p.taxId },
    { key: 'email', header: t('partner.email'), cell: (p) => p.email },
    { key: 'status', header: t('partner.status'), cell: (p) => <StatusLabel tone={p.active ? 'success' : 'neutral'}>{t(p.active ? 'partner.active' : 'partner.inactive')}</StatusLabel> },
  ];
  return (
    <ListWithPanel panel={panel} record={<PartnerPanel panel={panel} can={can} />}>
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {can('partner:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <ListTable arrangeable columns={columns} query={usePartnerList(search)} rowKey={(p) => p.id} onOpen={(p) => panel.open(p.id)} onPage={(page) => setSearch({ ...search, page })}
        empty={search.q ? t('partner.noMatch', { q: search.q }) : t('partner.empty')} />
    </ListWithPanel>
  );
}
