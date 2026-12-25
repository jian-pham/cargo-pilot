'use client';
import { CopyIcon, EyeIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/rowActions';
import { cargoColumns } from '@/common/grid/columns';
import { NewButton } from '@/common/components/NewButton';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { copyOf, formatListSearch, type ListSearch, parseListSearch, tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { freeNewRecord } from '@/common/navigation/tabs';
import { useRoleList } from './hooks';
import type { Role } from './types';

export function RoleList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('role');
  const common = useTranslations('common');
  const nav = useNavigate();
  const search = parseListSearch(address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ADM_ORG_ROL') + formatListSearch(next));
  const make = cargoColumns<Role>(t);
  const columns: ListColumn<Role>[] = [
    make.record('code'),
    make.text('name'),
    { key: 'kind', header: t('kind'), cell: (r) => <StatusLabel tone={r.system ? 'info' : 'neutral'}>{t(r.system ? 'system' : 'own')}</StatusLabel> },
  ];
  /** A role opens in a tab of its own (ADR 0026), where it is changed and deleted as well. */
  const open = ({ id }: Role) => nav.push(tabName('ADM_ORG_ROL', id));
  const actions: RowActions<Role> = {
    open,
    of: (r) => [
      { key: 'view', label: common('view'), icon: EyeIcon, run: () => open(r) },
      ...(can('role:write') ? [{ key: 'copy', label: t('copy'), icon: CopyIcon, run: () => nav.push(copyOf(freeNewRecord('ADM_ORG_ROL'), r.id)) }] : []),
    ],
  };
  return (
    <div className="grid gap-4">
      <SearchForm q={search.q} onSearch={(q) => setSearch({ ...search, q, page: 0 })}>
        {can('role:write') && <NewButton onClick={() => nav.push(freeNewRecord('ADM_ORG_ROL'))} />}
      </SearchForm>
      <CargoListGrid actions={actions} columns={columns} query={useRoleList(search)} rowKey={(r) => r.id} onPage={(next) => setSearch({ ...search, ...next })} empty={t('noMatch', { q: search.q })} />
    </div>
  );
}
