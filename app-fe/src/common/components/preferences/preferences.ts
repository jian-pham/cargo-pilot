'use client';
import { useSyncExternalStore } from 'react';
import { inLanguage, type Language, LANGUAGE_COOKIE } from '../../navigation/address';
import { parseTheme, type Theme } from './theme';

const remember = (name: string, value: string) => {
  document.cookie = `${name}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
};

/** Loads the same page in the other language: the texts come with the page. */
export function changeLanguage(language: Language) {
  remember(LANGUAGE_COOKIE, language);
  location.assign(inLanguage(location.pathname + location.search, language));
}

/** The width of the side menu. In a cookie, so the server draws it at once. */
export const rememberMenu = (wide: boolean) => remember('menu', wide ? 'wide' : 'small');

const themeUsers = new Set<() => void>();
function subscribeTheme(user: () => void) {
  themeUsers.add(user);
  return () => { themeUsers.delete(user); };
}

/**
 * Light, dark, or as the device is set. Kept in a cookie so the server draws the right one at once; `initial` is what the server
 * knew. The page itself holds the value, so every switch on it shows the same.
 */
export function useTheme(initial: Theme) {
  const theme = useSyncExternalStore(subscribeTheme, () => parseTheme(document.documentElement.dataset.theme), () => initial);
  function choose(next: Theme) {
    if (next === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    remember('theme', next);
    themeUsers.forEach((user) => user());
  }
  return [theme, choose] as const;
}
