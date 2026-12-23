'use client';
import { useTranslations } from 'next-intl';
import { NativeSelect, NativeSelectOption } from '@/common/ui/native-select';
import { useTheme } from './preferences';
import { type Theme, THEMES } from './theme';
import { useHydrated } from './useHydrated';

export function ThemeSwitch({ initial = 'system' }: { initial?: Theme }) {
  const t = useTranslations('theme');
  const [theme, choose] = useTheme(initial);
  return (
    <NativeSelect disabled={!useHydrated()} data-testid="theme" aria-label={t('label')} value={theme} onChange={(e) => choose(e.target.value as Theme)}>
      {THEMES.map((name) => <NativeSelectOption key={name} value={name}>{t(name)}</NativeSelectOption>)}
    </NativeSelect>
  );
}
