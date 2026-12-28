import { useTranslations } from 'next-intl';
import { usePlaceNames } from '@/common/form/places';
import { useLanguages } from '@/common/languages/hooks';
import type { ColumnChoice } from '@/common/settings/types';
import type { ColumnName, Difference, Option, OptionValue } from './types';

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

/** One side of a difference, in words. */
export function useDifferenceText() {
  const t = useTranslations('option');
  const text = useValueText();
  const languages = useLanguages();
  const columnsText = (columns: ColumnChoice[], names: ColumnName[], locked: boolean) => {
    const list = columns.map(({ name, width, hidden }) => {
      const more = [width, hidden && t('use.hidden').toLowerCase()].filter(Boolean).join(', ');
      return (names.find((one) => one.name === name)?.label ?? name) + (more && ` (${more})`);
    }).join(', ');
    return locked ? t('columnsLocked', { columns: list }) : list;
  };
  return (one: Difference, side: 'now' | 'then'): string => {
    if (one[side] === null) return t('noOwnValue');
    if (one.type === 'columns') return columnsText(one[side]!, one.columns, one[`${side}Locked`]);
    if (one.type === 'label') return Object.entries(one[side]!).map(([code, name]) => `${languages.find((language) => language.code === code)?.name ?? code}: ${name}`).join('; ');
    return text(one[side]!, one.type);
  };
}
