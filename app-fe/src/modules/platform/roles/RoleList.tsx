'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { NewButton } from '@/common/components/NewButton';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName } from '@/common/navigation/address';
import { AppLink, useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { freeNewRecord } from '@/common/navigation/tabs';
import { useRoleList } from './hooks';
import type { Role } from './types';

export function RoleList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('role');
  const nav = useNavigate();
  const search = parseListSearch(address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ADM_ORG_ROL') + formatListSearch(next));
  const make = cargoColumns<Role>(t);
  const columns: ListColumn<Role>[] = [
    { key: 'code', header: t('code'), cell: (r) => <AppLink href={tabName('ADM_ORG_ROL', r.id)} className="
      font-medium text-primary
      hover:underline
    ">{r.code}</AppLink> },
    make.text('name'),
    { key: 'kind', header: t('kind'), cell: (r) => <StatusLabel tone={r.system ? 'info' : 'neutral'}>{t(r.system ? 'system' : 'own')}</StatusLabel> },
  ];
  return (
    <div className="grid gap-4">
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {can('role:write') && <NewButton onClick={() => nav.push(freeNewRecord('ADM_ORG_ROL'))} />}
      </SearchForm>
      <CargoListGrid columns={columns} query={useRoleList(search)} rowKey={(r) => r.id} onPage={(page) => setSearch({ ...search, page })} empty={t('noMatch', { q: search.q })} />
    </div>
  );
}
