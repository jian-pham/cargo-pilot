'use client';
import { useLocale, useTranslations } from 'next-intl';
import { NativeSelect, NativeSelectOption } from '@/common/ui/native-select';
import { LANGUAGE_NAMES, type Language } from '../navigation/address';
import { changeLanguage } from './preferences';
import { useHydrated } from './useHydrated';

export function LocaleSwitch() {
  const label = useTranslations('common')('language');
  return (
    <NativeSelect disabled={!useHydrated()} data-testid="language" aria-label={label} value={useLocale()} onChange={(e) => changeLanguage(e.target.value as Language)}>
      {Object.entries(LANGUAGE_NAMES).map(([code, name]) => <NativeSelectOption key={code} value={code}>{name}</NativeSelectOption>)}
    </NativeSelect>
  );
}
