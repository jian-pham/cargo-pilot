'use client';
import { createContext, useContext } from 'react';

/**
 * The tab a component stands in. `path` and `search` are its own part of the address, also while it is hidden. `popups` is where its
 * dialogs and lists are drawn, so they are hidden with it. `screen` is the code of its screen, and null for one that has no settings
 * of its own.
 */
export type TabPlace = { key: string; path: string; search: string; popups: HTMLElement | null; screen: string | null;
  /** Whether it is the tab that is shown, asked at the moment of a key or an answer. */
  isActive: () => boolean;
};

export const TabContext = createContext<TabPlace | null>(null);
/** Apart from the place, so that going to another tab draws only what looks different in a hidden one. */
export const ActiveContext = createContext(true);

/** The target of the first page of this site, for a page that leads out of a failure. */
export const HomeContext = createContext('');

/** null outside a tab: the menu bar and the sign-in page. It stays the same when the user goes to another tab. */
export const useTabPlace = () => useContext(TabContext);

/** With `active`, and so drawn again each time its tab is shown or left. Only for what needs that: each button and field that asks makes going to another tab slower. */
export function useTab() {
  const place = useTabPlace();
  const active = useContext(ActiveContext);
  return place && { ...place, active };
}
