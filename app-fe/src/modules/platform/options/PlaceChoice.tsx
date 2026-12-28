'use client';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import type { Option } from '@/common/form/labelled';
import { usePlaces } from '@/common/form/places';
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/common/ui/combobox';

type Props = Omit<ComponentProps<typeof ComboboxInput>, 'value' | 'onChange'> & {
  kind: 'country' | 'time-zone'; value: string;
  /** The first entry: no value of its own. */
  follow: Option;
  /** As wide as its place. */
  wide?: boolean;
  onChoose: (value: string) => void;
};

/** A country or a time zone, to search by typing. */
export function PlaceChoice({ kind, value, follow, wide, onChoose, disabled, ...control }: Props) {
  const t = useTranslations('common');
  const { countries, timeZones } = usePlaces();
  const items = [follow, ...(kind === 'country' ? countries : timeZones)];
  return (
    // An emptied box is somebody about to type. Only the first entry takes the value away.
    <Combobox items={items} value={items.find((item) => item.value === value) ?? { value, label: value }} disabled={disabled}
      isItemEqualToValue={(a: Option, b: Option) => a.value === b.value} onValueChange={(item: Option | null) => { if (item && item.value !== value) onChoose(item.value); }}>
      <ComboboxInput {...control} disabled={disabled} className={wide ? 'w-full' : 'w-52'} />
      <ComboboxContent>
        <ComboboxEmpty>{t('nothingFound')}</ComboboxEmpty>
        <ComboboxList>{(item: Option) => <ComboboxItem key={item.value} value={item}>{item.label}</ComboboxItem>}</ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
