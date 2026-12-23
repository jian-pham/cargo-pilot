import { create } from 'zustand';

/**
 * An open tab. `path` is the {tab} part of the address and alone identifies it; `search` is what the tab showed last.
 * The key never changes, so a new record keeps its state when saving gives it an address.
 */
export type Tab = { key: string; path: string; search: string; title?: string };
export const MAX_TABS = 12;

/** `ready` once the tabs of an earlier page load have been read. */
type TabState = { tabs: Tab[]; ready: boolean; set: (tabs: Tab[]) => void };
export const useTabs = create<TabState>((set) => ({ tabs: [], ready: false, set: (tabs) => set({ tabs, ready: true }) }));

let counter = 0;
export const newTab = (path: string, search = ''): Tab => ({ key: `t${Date.now()}-${counter++}`, path, search });
