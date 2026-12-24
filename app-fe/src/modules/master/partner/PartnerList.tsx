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
import { usePartnerList } from './hooks';
import type { Partner } from './types';

export function PartnerList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations();
  const nav = useNavigate();
  const search = parseListSearch(address);
  const setSearch = (next: ListSearch) => nav.push(tabName('MDM_CMP_PTN') + formatListSearch(next));
  const columns: ListColumn<Partner>[] = [
    { key: 'code', header: t('partner.code'), cell: (p) => <AppLink href={tabName('MDM_CMP_PTN', p.id)} className="
      font-medium text-primary
      hover:underline
    ">{p.code}</AppLink> },
    { key: 'name', header: t('partner.name'), cell: (p) => p.name },
    { key: 'taxId', header: t('partner.taxId'), cell: (p) => p.taxId },
    { key: 'email', header: t('partner.email'), cell: (p) => p.email },
    { key: 'status', header: t('partner.status'), cell: (p) => <StatusLabel tone={p.active ? 'success' : 'neutral'}>{t(p.active ? 'partner.active' : 'partner.inactive')}</StatusLabel> },
  ];
  return (
    <div className="grid gap-4">
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {can('partner:write') && <NewButton onClick={() => nav.push(freeNewRecord('MDM_CMP_PTN'))} />}
      </SearchForm>
      <ListTable columns={columns} query={usePartnerList(search)} rowKey={(p) => p.id} onPage={(page) => setSearch({ ...search, page })}
        empty={search.q ? t('partner.noMatch', { q: search.q }) : t('partner.empty')} />
    </div>
  );
}
