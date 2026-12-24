'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { usePlaceNames } from '@/common/form/places';
import { SearchForm } from '@/common/form/SearchForm';
import { formatFilters, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useLocationList } from './hooks';
import { LocationFilters } from './LocationFilters';
import { LocationPanel } from './LocationPanel';
import { parseLocationSearch } from './queries';
import type { Location } from './types';

export function LocationList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('location');
  const nav = useNavigate();
  const places = usePlaceNames();
  const search = parseLocationSearch(address);
  const panel = useRecordPanel('MDM_LOC_LCN', address);
  const change = (part: Partial<typeof search>) => nav.push(tabName('MDM_LOC_LCN') + withOpen(formatFilters({ ...search, page: 0, ...part }), panel.id));
  const make = cargoColumns<Location>(t);
  const columns: ListColumn<Location>[] = [
    make.record('code'),
    make.text('name'),
    { key: 'country', header: t('country'), cell: (l) => places.country(l.country) },
    { key: 'kinds', header: t('kinds'), cell: (l) => l.kinds.map((kind) => t(`kindNames.${kind}`)).join(', ') },
    make.text('timeZone'),
    make.active((l) => l.active),
  ];
  const actions = useRecordActions<Location>(panel, { id: (l) => l.id, name: (l) => l.code, canEdit: () => can('location:write'), history: true });
  return (
    <ListWithPanel panel={panel} record={<LocationPanel panel={panel} can={can} />}>
      <SearchForm q={search.q} onSearch={(q) => change({ q: q.trim() })}>
        <LocationFilters search={search} onChange={change} />
        {can('location:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid arrangeable columns={columns} query={useLocationList(search)} rowKey={(l) => l.id} actions={actions} onPage={(page) => change({ page })}
        empty={t(search.q || search.kind || search.active ? 'noMatch' : 'empty')} />
    </ListWithPanel>
  );
}
