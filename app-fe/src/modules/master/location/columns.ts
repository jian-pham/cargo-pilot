import { useTranslations } from 'next-intl';
import { usePlaceNames } from '@/common/form/places';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import type { Location } from './types';

export function useLocationColumns(): ListColumn<Location>[] {
  const t = useTranslations('location');
  const places = usePlaceNames();
  const make = cargoColumns<Location>(t);
  return [
    make.record('code'),
    make.text('name'),
    { key: 'country', header: t('country'), cell: (l) => places.country(l.country) },
    { key: 'kinds', header: t('kinds'), cell: (l) => l.kinds.map((kind) => t(`kindNames.${kind}`)).join(', ') },
    make.text('timeZone'),
    make.active((l) => l.active),
  ];
}
