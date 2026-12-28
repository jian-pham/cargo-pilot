'use client';
import { useTranslations } from 'next-intl';
import { FilterSelect } from '../../components/FilterSelect';
import type { LocationSearch } from '../queries';
import { KINDS } from '../types';

type Props = { search: LocationSearch; onChange: (part: Partial<LocationSearch>) => void };

export function LocationFilters({ search, onChange }: Props) {
  const t = useTranslations('location');
  const filters = [
    { name: 'kind', label: t('kinds'), entries: [{ value: null, label: t('anyKind') }, ...KINDS.map((value) => ({ value, label: t(`kindNames.${value}`) }))] },
    { name: 'active', label: t('status'), entries: [{ value: null, label: t('anyStatus') }, { value: 'true', label: t('active') }, { value: 'false', label: t('inactive') }] },
  ] as const;
  return filters.map(({ name, label, entries }) => (
    <FilterSelect key={name} name={name} label={label} entries={entries} value={search[name]} className="w-36" onChange={(value) => onChange({ [name]: value })} />
  ));
}
