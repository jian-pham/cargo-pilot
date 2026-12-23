'use client';
import { createContext, useContext } from 'react';

/** The tab a component stands in. `popups` is where its dialogs and lists are drawn, so they are hidden with it. */
export type TabPlace = { key: string; active: boolean; popups: HTMLElement | null };

export const TabContext = createContext<TabPlace | null>(null);

/** null outside a tab: the menu bar and the sign-in page. A page of the system application counts as one tab without `popups`. */
export const useTab = () => useContext(TabContext);
