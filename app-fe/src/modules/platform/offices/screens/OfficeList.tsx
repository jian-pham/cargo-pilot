'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { PageButtons, useRowButtons } from '@/common/buttons/PageButtons';
import { NewButton } from '@/common/components/record/NewButton';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useOfficeList } from '../hooks';
import { OfficePanel } from '../components/OfficePanel';
import type { Office } from '../types';

export function OfficeList({ search: address, can, buttons }: Pick<ScreenProps, 'search' | 'can' | 'buttons'>) {
  const t = useTranslations('office');
  const nav = useNavigate();
  const search = parseListSearch(address);
  const panel = useRecordPanel('ADM_ORG_OFC', address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ADM_ORG_OFC') + withOpen(formatListSearch(next), panel.id));
  const make = cargoColumns<Office>(t);
  const columns: ListColumn<Office>[] = [
    make.record('code'),
    make.text('name'),
    make.text('timeZone'),
    make.text('activeUsers'),
    make.active((o) => o.active),
  ];
  const actions = useRecordActions<Office>(panel, { id: (o) => o.id, more: useRowButtons(buttons) });
  return (
    <ListWithPanel panel={panel} record={<OfficePanel panel={panel} can={can} buttons={buttons} />}>
      <SearchForm q={search.q} onSearch={(q) => setSearch({ ...search, q, page: 0 })}>
        <PageButtons place="LIST" buttons={buttons} />
        {can('office:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid columns={columns} query={useOfficeList(search)} rowKey={(o) => o.id} actions={actions} onPage={(next) => setSearch({ ...search, ...next })} empty={t('noMatch', { q: search.q })} />
    </ListWithPanel>
  );
}
