import { create } from 'zustand';

/** An open tab. The key never changes, so a new record keeps its state when saving gives it a URL. */
export type Tab = { key: string; path: string; title?: string };
export const MAX_TABS = 12;

type TabState = { tabs: Tab[]; set: (tabs: Tab[]) => void };
export const useTabs = create<TabState>((set) => ({ tabs: [], set: (tabs) => set({ tabs }) }));

let counter = 0;
export const newTab = (path: string): Tab => ({ key: `t${Date.now()}-${counter++}`, path });
