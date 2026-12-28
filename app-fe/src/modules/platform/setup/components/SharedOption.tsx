'use client';
import { useTranslations } from 'next-intl';
import { OptionChoice } from '../../options/components/OptionChoice';
import type { Option, OptionSubject } from '../../options/types';
import { From } from './From';

/** One that this screen shares with others, such as the rows on a page. It is set here for this screen only. */
export function SharedOption({ place, subject, option, disabled }: { place: string; subject: OptionSubject; option: Option; disabled: boolean }) {
  const t = useTranslations('setup');
  const here = option.screens.find(({ code }) => code === place);
  if (!here) return null;
  const shared = t('shared', { name: subject.label, screens: option.screens.length });
  return (
    <OptionChoice place={place} option={option} label={option.label} help={option.help} value={here.value} follows={{ text: t('allScreens'), value: option.value ?? option.initial }} disabled={disabled}
      below={<From place={here.value !== null ? t('thisScreen') : option.value !== null ? shared : t('product')} />} />
  );
}
