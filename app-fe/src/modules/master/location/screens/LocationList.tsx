'use client';
import { useTranslations } from 'next-intl';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { PageButtons, useRowButtons } from '@/common/buttons/PageButtons';
import { NewButton } from '@/common/components/record/NewButton';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatFilters, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useLocationColumns } from '../columns';
import { LocationFilters } from '../components/LocationFilters';
import { LocationPanel } from '../components/LocationPanel';
import { useLocationList } from '../hooks';
import { parseLocationSearch } from '../queries';
import type { Location } from '../types';

export function LocationList({ search: address, can, buttons }: Pick<ScreenProps, 'search' | 'can' | 'buttons'>) {
  const t = useTranslations('location');
  const nav = useNavigate();
  const search = parseLocationSearch(address);
  const panel = useRecordPanel('MDM_LOC_LCN', address);
  const change = (part: Partial<typeof search>) => nav.push(tabName('MDM_LOC_LCN') + withOpen(formatFilters({ ...search, page: 0, ...part }), panel.id));
  const actions = useRecordActions<Location>(panel, { id: (l) => l.id, more: useRowButtons(buttons) });
  return (
    <ListWithPanel panel={panel} record={<LocationPanel panel={panel} can={can} buttons={buttons} />}>
      <SearchForm q={search.q} onSearch={(q) => change({ q: q.trim() })}>
        <LocationFilters search={search} onChange={change} />
        <PageButtons place="LIST" buttons={buttons} />
        {can('location:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid arrangeable columns={useLocationColumns()} query={useLocationList(search)} rowKey={(l) => l.id} actions={actions} onPage={change}
        empty={t(search.q || search.kind || search.active ? 'noMatch' : 'empty')} />
    </ListWithPanel>
  );
}
