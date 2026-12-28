import { useTranslations } from 'next-intl';
import { usePlaceNames } from '@/common/form/places';
import type { Option, OptionValue } from './types';

/** A value as people read it. */
export function useValueText() {
  const t = useTranslations('option');
  const places = usePlaceNames();
  return (value: OptionValue, type?: Option['type']) => {
    if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
    if (value === '') return t('nothing');
    if (value === 'optional' || value === 'required' || value === 'hidden') return t(`use.${value}`);
    return type === 'country' ? `${places.country(String(value))} (${value})` : String(value);
  };
}
