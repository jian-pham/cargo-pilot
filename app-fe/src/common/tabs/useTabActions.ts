import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { noteScreen } from '@/common/failures/actions';
import { parseNth, startSearch, tabId } from '@/common/navigation/address';
import { currentSearch, useNavigate } from '@/common/navigation/links';
import { copyTab, MAX_TABS, newTab, type Tab, useTabs } from '@/common/navigation/tabs';
import { isUnsaved } from '@/common/navigation/unsaved';
import type { Asking } from './LeaveQuestion';
import { readersOf, type Renewing } from './Renewal';
import type { TabSite } from './site';
import { idOf, type useOpenTabs } from './useOpenTabs';

/** What can be done with the open tabs, and what is under way: questions about unsaved text, and tabs that start over. */
export function useTabActions(site: TabSite, { tabs, set, isHere, setLimitHit }: ReturnType<typeof useOpenTabs>) {
  const nav = useNavigate();
  const client = useQueryClient();
  const [asking, setAsking] = useState<Asking[]>([]);
  const [renewing, setRenewing] = useState<Renewing[]>([]);
  const isRenewing = ({ key }: Tab) => renewing.some((one) => one.key === key);
  /** What could not be loaded again around a tab that was refreshed. It is drawn from what was there before, and says so. */
  const [old, setOld] = useState<{ key: string; error: Error } | null>(null);
  const crashed = useRef(new Set<string>());

  function title(tab: Tab) {
    const nth = parseNth(tab.search);
    return site.title(tab) + (nth > 1 ? ` (${nth})` : '');
  }

  function close(keys: string[]) {
    // By key: while the question was open, a tab may have been replaced by a renamed one.
    const rest = tabs.filter((tab) => !keys.includes(tab.key));
    const index = tabs.findIndex(isHere);
    for (const tab of tabs) if (!rest.includes(tab)) noteScreen('close', tab.path);
    setLimitHit(false);
    if (index >= 0 && !rest.includes(tabs[index]!)) {
      const next = tabs.slice(index).find((tab) => rest.includes(tab)) ?? rest.at(-1);
      nav.push(next ? next.path + next.search : site.home);
    }
    set(rest.length ? rest : [newTab(site.home)]);
  }

  /** Loads all data of this tab again and draws its screen anew, with this search. The other tabs stay as they are. */
  function renew(key: string | undefined, searchOf: (search: string) => string) {
    const tab = tabs.find((other) => other.key === key);
    if (!tab || isRenewing(tab) || !site.isKnown(tab.path)) return;
    // Asked of the address itself: on a slow device what is drawn is behind it, and a search of a moment ago would stay.
    const now = isHere(tab) ? currentSearch(nav.href(tab.path)) : null;
    const active = now !== null && tabId(tab.path, now) === idOf(tab);
    const next = searchOf(active ? now : tab.search);
    const moves = active && next !== now;
    setRenewing((all) => [...all, { key: tab.key, left: moves ? tab.path + now : null, readers: readersOf(client), crashed: crashed.current.has(tab.key) }]);
    set(tabs.map((other) => (other === tab ? { ...tab, search: next } : other)));
    if (moves) nav.replace(tab.path + next);
  }

  /** Everything is there, so the tab is drawn anew, under another key. A question that waits means that tab too. */
  function drawAgain(key: string, error: Error | null) {
    const { key: fresh } = newTab('');
    set(useTabs.getState().tabs.map((tab) => (tab.key === key ? { ...tab, key: fresh } : tab)));
    setAsking((all) => all.map((question) => ({ ...question, keys: question.keys.map((one) => (one === key ? fresh : one)) })));
    setRenewing((all) => all.filter((one) => one.key !== key));
    setOld((before) => (error ? { key: fresh, error } : before));
  }

  /** As if the tab was just opened: without its search, filters, open record and text. */
  const refresh = ([key]: string[]) => renew(key, startSearch);

  /** The same address in one more tab, beside the first, which is then shown. */
  function duplicate(tab: Tab) {
    if (tabs.length >= MAX_TABS) return setLimitHit(true);
    const copy = copyTab(tabs, tab);
    set(tabs.toSpliced(tabs.indexOf(tab) + 1, 0, copy));
    nav.push(copy.path + copy.search);
  }

  const forget = (host: string) => setAsking((all) => all.filter((question) => question.host !== host));

  /**
   * Asks first when text in one of these tabs would be lost. One question for all of them, in the first of these tabs or in the one that is
   * shown, so that the user sees what it is about and the other tabs stay usable. `agreed` are the tabs whose text may go.
   */
  function act(action: Asking['action'], chosen: Tab[], agreed: string[] = []) {
    const keys = chosen.map((tab) => tab.key);
    const unsaved = chosen.filter((tab) => isUnsaved(tab.key));
    if (unsaved.every((tab) => agreed.includes(tab.key))) return (action === 'close' ? close : refresh)(keys);
    const host = unsaved.find(isHere) ?? unsaved[0]!;
    setAsking((all) => [...all.filter((question) => question.host !== host.key),
      { host: host.key, action, keys, unsaved: unsaved.map((tab) => tab.key), names: unsaved.map(title) }]);
    if (!isHere(host)) nav.push(host.path + host.search);
  }

  /** The user may have typed in another of these tabs since the question was asked, so it is asked again for that one. */
  function agree({ host, action, keys, unsaved }: Asking) {
    forget(host);
    act(action, tabs.filter((tab) => keys.includes(tab.key)), unsaved);
  }

  return {
    title, act, agree, forget, asking, duplicate, isRenewing, renewing, old, drawAgain,
    noteCrash: (key: string) => { crashed.current.add(key); },
    /** Draws a tab anew that failed, with the search that it has. */
    openAgain: (key: string) => renew(key, (same) => same),
  };
}
