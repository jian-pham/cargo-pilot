'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Theme } from './theme';

/** Light, dark, or as the device is set. Kept in a cookie so the server draws the right one at once. */
export function ThemeSwitch({ initial }: { initial: Theme }) {
  const t = useTranslations('theme');
  const [theme, setTheme] = useState(initial);
  function choose(next: Theme) {
    setTheme(next);
    if (next === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    document.cookie = `theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }
  return (
    <select aria-label={t('label')} value={theme} onChange={(e) => choose(e.target.value as Theme)}
      className="h-8 rounded-md border border-input bg-background px-2">
      <option value="system">{t('system')}</option>
      <option value="light">{t('light')}</option>
      <option value="dark">{t('dark')}</option>
    </select>
  );
}
