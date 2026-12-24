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
import { useOfficeList } from './hooks';
import { OfficePanel } from './OfficePanel';
import type { Office } from './types';

export function OfficeList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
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
  const actions = useRecordActions<Office>(panel, { id: (o) => o.id, name: (o) => o.code, canEdit: () => can('office:write'), history: true });
  return (
    <ListWithPanel panel={panel} record={<OfficePanel panel={panel} can={can} />}>
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {can('office:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid columns={columns} query={useOfficeList(search)} rowKey={(o) => o.id} actions={actions} onPage={(page) => setSearch({ ...search, page })} empty={t('noMatch', { q: search.q })} />
    </ListWithPanel>
  );
}
