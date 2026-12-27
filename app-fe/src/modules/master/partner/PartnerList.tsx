'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { PageButtons, useRowButtons } from '@/common/buttons/PageButtons';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { usePartnerList } from './hooks';
import { PartnerPanel } from './PartnerPanel';
import type { Partner } from './types';

export function PartnerList({ search: address, can, buttons }: Pick<ScreenProps, 'search' | 'can' | 'buttons'>) {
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
  const actions = useRecordActions<Partner>(panel, { id: (p) => p.id, more: useRowButtons(buttons) });
  return (
    <ListWithPanel panel={panel} record={<PartnerPanel panel={panel} can={can} buttons={buttons} />}>
      <SearchForm q={search.q} onSearch={(q) => setSearch({ ...search, q, page: 0 })}>
        <PageButtons place="LIST" buttons={buttons} />
        {can('partner:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid arrangeable columns={columns} query={usePartnerList(search)} rowKey={(p) => p.id} actions={actions} onPage={(next) => setSearch({ ...search, ...next })}
        empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
    </ListWithPanel>
  );
}
