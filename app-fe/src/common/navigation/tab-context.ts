'use client';
import { createContext, useContext } from 'react';

/**
 * The tab a component stands in. `path` and `search` are its own part of the address, also while it is hidden. `popups` is where its
 * dialogs and lists are drawn, so they are hidden with it. `screen` is the code of its screen, and null for one that has no settings
 * of its own.
 */
export type TabPlace = { key: string; path: string; search: string; active: boolean; popups: HTMLElement | null; screen: string | null };

export const TabContext = createContext<TabPlace | null>(null);

/** The target of the first page of this site, for a page that leads out of a failure. */
export const HomeContext = createContext('');

/** null outside a tab: the menu bar and the sign-in page. */
export const useTab = () => useContext(TabContext);
