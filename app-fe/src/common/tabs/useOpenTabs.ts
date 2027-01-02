import { useEffect, useRef, useState } from 'react';
import { tabId } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { MAX_TABS, newTab, type Tab, useTabs } from '@/common/navigation/tabs';
import type { TabSite } from './site';

export const idOf = (tab: Tab) => tabId(tab.path, tab.search);

/** The tabs of an earlier page load, with fresh keys: one may carry the same key as the first tab of this load. */
function savedTabs(storageKey: string, site: TabSite): Tab[] {
  let saved: Tab[] = [];
  try {
    saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]') as Tab[];
  } catch { /* unreadable: start empty */ }
  return saved.filter((tab) => site.isKnown(tab.path)).map((tab) => ({ ...tab, key: newTab(tab.path).key }));
}

/** The list of open tabs, kept over a reload, and the address: a changed one opens a tab, or shows another one. `allowed`: this user may open the address. */
export function useOpenTabs(site: TabSite, { path, search, allowed }: { path: string; search: string; allowed: boolean }) {
  const nav = useNavigate();
  const { tabs, ready, set } = useTabs();
  const [first] = useState<Tab>(() => ({ key: 'first', path, search }));
  const [limitHit, setLimitHit] = useState(false);
  const storageKey = `cargo-pilot.tabs.${site.owner}`;
  const here = tabId(path, search);
  const isHere = (tab: Tab) => idOf(tab) === here;

  // The saved list is read after hydration: the server cannot know it.
  useEffect(() => {
    const saved = savedTabs(storageKey, site);
    const match = saved.find(isHere);
    set(match ? saved.map((tab) => (tab === match ? { ...tab, key: first.key, search: first.search } : tab)) : [...saved.slice(0, MAX_TABS - 1), ...(allowed ? [first] : [])]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only once, for the tab list this page started with
  }, []);

  useEffect(() => {
    if (tabs.length) sessionStorage.setItem(storageKey, JSON.stringify(tabs));
  }, [tabs, storageKey]);

  // Only a changed address opens a tab, or changes the search of the one it names. Saving a new record or closing a
  // tab changes the list just before the address follows; reacting to the list would open the old address again.
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || handled.current === path + search) return;
    const before = handled.current;
    handled.current = path + search;
    if (!allowed) return;
    if (tabs.some((tab) => idOf(tab) === here)) {
      if (tabs.some((tab) => idOf(tab) === here && tab.search !== search)) set(tabs.map((tab) => (idOf(tab) === here ? { ...tab, search } : tab)));
      return;
    }
    if (tabs.length < MAX_TABS) {
      set([...tabs, newTab(path, search)]);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is outside React (Back, a typed link); its effect on the tabs is known only here
      setLimitHit(false);
    } else {
      setLimitHit(true);
      const stay = tabs.find((tab) => tab.path + tab.search === before) ?? tabs.at(-1)!;
      nav.replace(stay.path + stay.search);
    }
  }, [path, search, here, tabs, ready, allowed, set, nav]);

  // The address is ahead of the list for a moment. A tab that stays as it was stays the same object, so that its screen is not drawn again (TabBody).
  const shown = (ready ? tabs : allowed ? [first] : []).map((tab) => (isHere(tab) && tab.search !== search ? { ...tab, search } : tab));
  return { tabs, set, shown, isHere, limitHit, setLimitHit };
}
