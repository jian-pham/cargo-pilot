'use client';
import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Loading } from '@/common/components/Loading';
import { FailureNotice } from '@/common/components/SaveFailure';
import { noteScreen } from '@/common/failures/actions';
import { parseNth, startSearch, tabId } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { HomeContext, TabContext, type TabPlace } from '@/common/navigation/tab-context';
import { copyTab, MAX_TABS, moveTab, newTab, type Tab, useTabs } from '@/common/navigation/tabs';
import { isUnsaved } from '@/common/navigation/unsaved';
import { readersOf, Renewal, type Renewing } from './Renewal';
import { TabBoundary } from './TabBoundary';
import { TabStrip } from './TabStrip';

/** What a site puts into its tabs: that of the tenants, and that of system administrators. */
export type TabSite = {
  /** Whose tabs these are. They are kept under this name over a reload. */
  owner: string;
  /** The tab that is left when the last one is closed. */
  home: string;
  isKnown: (path: string) => boolean;
  /** Whether this user may open it. */
  isAllowed: (path: string) => boolean;
  /** Without the number of a copy. */
  title: (tab: Tab) => string;
  /** The code under which the settings of a screen are kept, or null. */
  screen: (path: string) => string | null;
  /**
   * What the site loads outside the tabs and their screens are drawn from, such as the rights and buttons of this user. Refreshing a tab loads
   * it again too. What a screen loads itself needs no line here: that is found out.
   */
  around: QueryKey[];
  draw: (tab: Tab) => ReactNode;
};

type Props = {
  site: TabSite; path: string; search: string;
  /** What an unknown address shows. */
  missing: ReactNode;
  /** What an address shows that this user may not open. */
  forbidden?: ReactNode;
};

/** A question that waits in the tab `host`. `keys` are the tabs that it is about, `unsaved` those of them whose text would be lost. */
type Asking = { host: string; action: 'close' | 'refresh'; keys: string[]; unsaved: string[]; names: string[] };

const idOf = (tab: Tab) => tabId(tab.path, tab.search);

/**
 * The URL says which tab is active; the store only lists the open ones. Every open tab stays mounted and is
 * hidden, so what the user typed survives switching.
 */
export function TabHost({ site, path, search, missing, forbidden }: Props) {
  const t = useTranslations('tabs');
  const failures = useTranslations('failures');
  const nav = useNavigate();
  const client = useQueryClient();
  const { tabs, ready, set } = useTabs();
  const [first] = useState<Tab>(() => ({ key: 'first', path, search }));
  const [limitHit, setLimitHit] = useState(false);
  const storageKey = `cargo-pilot.tabs.${site.owner}`;

  const here = tabId(path, search);
  const isHere = (tab: Tab) => idOf(tab) === here;
  const [asking, setAsking] = useState<Asking[]>([]);
  const [renewing, setRenewing] = useState<Renewing[]>([]);
  const isRenewing = ({ key }: Tab) => renewing.some((one) => one.key === key);
  /** What could not be loaded again around a tab that was refreshed. It is drawn from what was there before, and says so. */
  const [old, setOld] = useState<{ key: string; error: Error } | null>(null);
  const crashed = useRef(new Set<string>());
  const known = site.isKnown(path);
  const allowed = known && site.isAllowed(path);

  // Before the first drawing is done: a screen that crashes in it is reported at once.
  useInsertionEffect(() => { if (allowed) noteScreen('open', path); }, [allowed, path]);

  // The saved list is read after hydration: the server cannot know it.
  useEffect(() => {
    let saved: Tab[] = [];
    try {
      saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]') as Tab[];
    } catch { /* unreadable: start empty */ }
    // Fresh keys: a tab saved by an earlier page load may carry the same key as this load's first tab.
    saved = saved.filter((tab) => site.isKnown(tab.path)).map((tab) => ({ ...tab, key: newTab(tab.path).key }));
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
    const active = isHere(tab);
    const next = searchOf(active ? search : tab.search);
    const moves = active && next !== search;
    setRenewing((all) => [...all, { key: tab.key, left: moves ? path + search : null, readers: readersOf(client), crashed: crashed.current.has(tab.key) }]);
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

  // The address is ahead of the list for a moment.
  const shown = (ready ? tabs : allowed ? [first] : []).map((tab) => (isHere(tab) ? { ...tab, search } : tab));
  const kept = (tab: Tab) => tabs.find(({ key }) => key === tab.key) ?? tab;
  return (
    <HomeContext value={site.home}>
      <TabStrip tabs={shown.map((tab) => ({ tab, id: idOf(tab), title: title(tab), active: isHere(tab) }))} onAct={act}
        onCopy={(tab) => duplicate(kept(tab))} onMove={(key, to) => set(moveTab(tabs, key, to))} />
      {limitHit && <div className="border-b border-border p-2"><Notice tone="error">{t('tabLimit', { max: MAX_TABS })}</Notice></div>}
      {missing && <div className="min-h-0 flex-1 overflow-auto p-6">{missing}</div>}
      {known && !allowed && !shown.some(isHere) && <div className="min-h-0 flex-1 overflow-auto p-6">{forbidden}</div>}
      {renewing.map((one) => <Renewal key={one.key} renewing={one} waits={one.left === path + search} around={site.around} onDone={(error) => drawAgain(one.key, error)} />)}
      {shown.map((tab) => (
        <TabPanel key={tab.key} place={{ key: tab.key, path: tab.path, search: tab.search, active: isHere(tab), screen: site.screen(tab.path) }}>
          {old?.key === tab.key && <div className="mb-4"><FailureNotice error={old.error} before={failures('notRefreshed')} /></div>}
          {isRenewing(tab) ? <Loading /> : <TabBoundary path={tab.path} onCrash={() => crashed.current.add(tab.key)} onAgain={() => renew(tab.key, (same) => same)}>{site.draw(tab)}</TabBoundary>}
          <LeaveQuestion asking={asking.find(({ host }) => host === tab.key)} onCancel={() => forget(tab.key)} onConfirm={agree} />
        </TabPanel>
      ))}
    </HomeContext>
  );
}

function LeaveQuestion({ asking, onCancel, onConfirm }: { asking?: Asking; onCancel: () => void; onConfirm: (asking: Asking) => void }) {
  const t = useTranslations('tabs');
  const refresh = asking?.action === 'refresh';
  return (
    <ConfirmDialog open={asking !== undefined} title={t(refresh ? 'refreshTitle' : 'unsavedTitle')} text={t('unsavedText', { name: asking?.names.join(', ') ?? '' })}
      action={t(refresh ? 'refreshAnyway' : 'discard')} onCancel={onCancel} onConfirm={() => { if (asking) onConfirm(asking); }} />
  );
}

/** The screen scrolls; its dialogs and lists stand beside it, so they are not cut off, and are hidden with it. */
export function TabPanel({ place: { key, path, search, active, screen }, children }: { place: Omit<TabPlace, 'popups'>; children: ReactNode }) {
  const [popups, setPopups] = useState<HTMLElement | null>(null);
  const place = useMemo(() => ({ key, path, search, active, popups, screen }), [key, path, search, active, popups, screen]);
  return (
    <section role="tabpanel" hidden={!active} className="relative min-h-0 flex-1">
      {/* The animation starts again each time the section is shown. From above, so that nothing reaches below the page and brings a scrollbar. A screen asks how wide this is (`@md:`), never how wide the window is. */}
      <TabContext value={place}>
        <div className="
          @container h-full animate-in overflow-auto p-6 duration-200 ease-out fade-in-0 slide-in-from-top-2
          motion-reduce:animate-none
        ">{children}</div>
      </TabContext>
      <div ref={setPopups} data-popups />
    </section>
  );
}
