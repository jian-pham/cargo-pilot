'use client';
import { EyeIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { NewButton } from '@/common/components/record/NewButton';
import { SearchForm } from '@/common/form/SearchForm';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/rowActions';
import { OptScreen } from '@/common/logic/opts';
import { formatListSearch, type ListSearch, parseListSearch, tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { freeNewRecord } from '@/common/navigation/tabs';
import { useTried } from '../../order/useTried';
import { useBlColumns } from './columns';
import { useBls } from '../hooks';
import { BL_OPTS } from '../options/opts';
import type { Bl } from '../types';

/** One opens in a tab of its own (ADR 0026): it is too large to stand beside its list. */
export function BlList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('demoBl');
  const common = useTranslations('common');
  const nav = useNavigate();
  const { tried } = useTried();
  const search = parseListSearch(address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ACC_OPR_DBL') + formatListSearch(next));
  const actions: RowActions<Bl> = { of: ({ id }) => [{ key: 'detail', label: common('detail'), icon: EyeIcon, run: () => nav.push(tabName('ACC_OPR_DBL', id)) }] };
  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchForm q={search.q} onSearch={(q) => setSearch({ ...search, q, page: 0 })}>
        {can('demo-bl:write') && <NewButton onClick={() => nav.push(freeNewRecord('ACC_OPR_DBL'))} />}
      </SearchForm>
      <OptScreen sheet={BL_OPTS} chosen={tried}>
        <CargoListGrid actions={actions} columns={useBlColumns()} query={useBls(search)} rowKey={(bl) => bl.id} onPage={(next) => setSearch({ ...search, ...next })}
          empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
      </OptScreen>
    </div>
  );
}
