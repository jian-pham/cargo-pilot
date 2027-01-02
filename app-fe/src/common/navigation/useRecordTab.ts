import { useEffect } from 'react';
import { tabName } from './address';
import { useNavigate } from './links';
import { type Tab, useTabs } from './tabs';
import { useIsInSight, useIsShown } from './useIsShown';

/**
 * Gives the tab of a record its title. What it returns is called when a new record was saved, and gives the tab the address of that
 * record. The tab keeps its key, so the form is not mounted again.
 */
export function useRecordTab(program: string, tabKey: string, title: string) {
  const nav = useNavigate();
  const isShown = useIsShown();
  const isInSight = useIsInSight();
  const change = (next: Partial<Tab>) => {
    const { tabs, set } = useTabs.getState();
    set(tabs.map((tab) => (tab.key === tabKey ? { ...tab, ...next } : tab)));
  };
  // Followed in the list itself: after a page load the tab gets into it only after this screen was drawn.
  const isBehind = useTabs(({ tabs }) => tabs.some((tab) => tab.key === tabKey && tab.title !== title));
  useEffect(() => { if (isBehind) change({ title }); });
  return (id: number, newTitle: string) => {
    if (!isShown()) return;
    const path = tabName(program, id);
    change({ title: newTitle, path, search: '' });
    // The address is that of another tab when the user went there meanwhile.
    if (isInSight()) nav.replace(path);
  };
}
