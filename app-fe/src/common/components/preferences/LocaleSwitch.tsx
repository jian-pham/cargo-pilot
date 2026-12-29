'use client';
import { useLocale, useTranslations } from 'next-intl';
import { LANGUAGE_NAMES, type Language } from '../../navigation/address';
import { PreferenceSelect } from './PreferenceSelect';
import { changeLanguage } from './preferences';

const OPTIONS = Object.entries(LANGUAGE_NAMES).map(([value, label]) => ({ value: value as Language, label }));

export function LocaleSwitch() {
  const label = useTranslations('common')('language');
  return <PreferenceSelect label={label} testId="language" value={useLocale() as Language} options={OPTIONS} onChoose={changeLanguage} />;
}
