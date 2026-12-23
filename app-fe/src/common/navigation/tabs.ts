import { create } from 'zustand';
import { newRecord, tabId } from './address';
import { isUnsaved } from './unsaved';

/**
 * An open tab. `path` is the {tab} part of the address; `search` is what the tab showed last. `tabId` of both tells it apart.
 * The key never changes, so a new record keeps its state when saving gives it an address.
 */
export type Tab = { key: string; path: string; search: string; title?: string };
export const MAX_TABS = 12;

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

/** The same tabs with one of them at another place. */
export function moveTab(tabs: Tab[], key: string, to: number): Tab[] {
  const moved = tabs.find((tab) => tab.key === key);
  if (!moved || to < 0 || to >= tabs.length) return tabs;
  return tabs.filter((tab) => tab !== moved).toSpliced(to, 0, moved);
}

let counter = 0;
export const newTab = (path: string, search = ''): Tab => ({ key: `t${Date.now()}-${counter++}`, path, search });
