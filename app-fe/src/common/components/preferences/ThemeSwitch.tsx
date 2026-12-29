'use client';
import { useTranslations } from 'next-intl';
import { PreferenceSelect } from './PreferenceSelect';
import { useTheme } from './preferences';
import { type Theme, THEMES } from './theme';

export function ThemeSwitch({ initial = 'system' }: { initial?: Theme }) {
  const t = useTranslations('theme');
  const [theme, choose] = useTheme(initial);
  return <PreferenceSelect label={t('label')} testId="theme" value={theme} options={THEMES.map((name) => ({ value: name, label: t(name) }))} onChoose={choose} />;
}
