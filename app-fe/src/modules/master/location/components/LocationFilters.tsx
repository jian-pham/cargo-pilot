'use client';
import { useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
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
    <Select key={name} items={entries} value={search[name] || null} onValueChange={(value: string | null) => onChange({ [name]: value ?? '' })}>
      <SelectTrigger data-testid={`filter-${name}`} aria-label={label} className="w-36"><SelectValue /></SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {entries.map((entry) => <SelectItem key={entry.label} value={entry.value}>{entry.label}</SelectItem>)}
      </SelectContent>
    </Select>
  ));
}
