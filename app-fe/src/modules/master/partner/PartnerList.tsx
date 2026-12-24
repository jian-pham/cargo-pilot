'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { usePartnerList } from './hooks';
import { PartnerPanel } from './PartnerPanel';
import type { Partner } from './types';

export function PartnerList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('partner');
  const nav = useNavigate();
  const search = parseListSearch(address);
  const panel = useRecordPanel('MDM_CMP_PTN', address);
  const setSearch = (next: ListSearch) => nav.push(tabName('MDM_CMP_PTN') + withOpen(formatListSearch(next), panel.id));
  const make = cargoColumns<Partner>(t);
  const columns: ListColumn<Partner>[] = [
    make.record('code'),
    make.text('name'),
    make.text('taxId'),
    make.text('email'),
    make.active((p) => p.active),
  ];
  const actions = useRecordActions<Partner>(panel, { id: (p) => p.id, name: (p) => p.code, canEdit: () => can('partner:write'), history: true });
  return (
    <ListWithPanel panel={panel} record={<PartnerPanel panel={panel} can={can} />}>
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {can('partner:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid arrangeable columns={columns} query={usePartnerList(search)} rowKey={(p) => p.id} actions={actions} onPage={(page) => setSearch({ ...search, page })}
        empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
    </ListWithPanel>
  );
}
