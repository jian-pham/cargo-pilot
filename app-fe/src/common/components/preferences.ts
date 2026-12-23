'use client';
import { useState } from 'react';
import { inLanguage, type Language, LANGUAGE_COOKIE } from '../navigation/address';
import type { Theme } from './theme';

const remember = (name: string, value: string) => {
  document.cookie = `${name}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
};

/** Loads the same page in the other language: the texts come with the page. */
export function changeLanguage(language: Language) {
  remember(LANGUAGE_COOKIE, language);
  location.assign(inLanguage(location.pathname + location.search, language));
}

/** Light, dark, or as the device is set. Kept in a cookie so the server draws the right one at once. */
export function useTheme(initial: Theme) {
  const [theme, setTheme] = useState(initial);
  function choose(next: Theme) {
    setTheme(next);
    if (next === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    remember('theme', next);
  }
  return [theme, choose] as const;
}
