import { create } from 'zustand';
import { newRecord, tabId, withNth } from './address';
import { isUnsaved } from './unsaved';

/**
 * An open tab. `path` is the {tab} part of the address; `search` is what the tab showed last. `tabId` of both tells it apart.
 * The key never changes, so a new record keeps its state when saving gives it an address.
 */
export type Tab = { key: string; path: string; search: string; title?: string };
export const MAX_TABS = 10;

/** `ready` once the tabs of an earlier page load have been read. */
type TabState = { tabs: Tab[]; ready: boolean; set: (tabs: Tab[]) => void };
export const useTabs = create<TabState>((set) => ({ tabs: [], ready: false, set: (tabs) => set({ tabs, ready: true }) }));

/** Where "New" leads: an open new record in which nothing is typed yet, else one more. */
export function freeNewRecord(code: string): string {
  const { tabs } = useTabs.getState();
  for (let nth = 1; ; nth++) {
    const target = newRecord(code, nth);
    const open = tabs.find((tab) => tabId(tab.path, tab.search) === target);
    if (!open || !isUnsaved(open.key)) return target;
  }
}

/** Where the menu leads: back to an open tab as it was left. Of several copies that is the one that is shown (`here`), else the first. */
export function openTarget(tabs: Tab[], path: string, here: string): string {
  const copies = tabs.filter((tab) => tab.path === path);
  return path + ((copies.find((tab) => tabId(tab.path, tab.search) === here) ?? copies[0])?.search ?? '');
}

/** One more tab with the same address, and with the first number that is free. What was typed is not copied. */
export function copyTab(tabs: Tab[], { path, search, title }: Tab): Tab {
  const taken = tabs.map((tab) => tabId(tab.path, tab.search));
  let nth = 1;
  while (taken.includes(path + withNth('', nth))) nth++;
  return { ...newTab(path, withNth(search, nth)), title };
}

/** The same tabs with one of them at another place. */
export function moveTab(tabs: Tab[], key: string, to: number): Tab[] {
  const moved = tabs.find((tab) => tab.key === key);
  if (!moved || to < 0 || to >= tabs.length) return tabs;
  return tabs.filter((tab) => tab !== moved).toSpliced(to, 0, moved);
}

let counter = 0;
export const newTab = (path: string, search = ''): Tab => ({ key: `t${Date.now()}-${counter++}`, path, search });
