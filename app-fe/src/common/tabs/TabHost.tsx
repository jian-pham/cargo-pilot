'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { parseNth, tabId } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { TabContext, type TabPlace } from '@/common/navigation/tab-context';
import { copyTab, MAX_TABS, moveTab, newTab, type Tab, useTabs } from '@/common/navigation/tabs';
import { isUnsaved } from '@/common/navigation/unsaved';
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
  /** Makes the tab ask for its data again. It is drawn anew after that. */
  reload: (tab: Tab) => void;
  draw: (tab: Tab) => ReactNode;
};

type Props = {
  site: TabSite; path: string; search: string;
  /** What an unknown address shows. */
  missing: ReactNode;
  /** What an address shows that this user may not open. */
  forbidden?: ReactNode;
};

/** What waits for an answer, and the names of the tabs with text that is not saved. */
type Asking = { action: 'close' | 'refresh'; keys: string[]; names: string[] };

const idOf = (tab: Tab) => tabId(tab.path, tab.search);

/**
 * The URL says which tab is active; the store only lists the open ones. Every open tab stays mounted and is
 * hidden, so what the user typed survives switching.
 */
export function TabHost({ site, path, search, missing, forbidden }: Props) {
  const t = useTranslations('tabs');
  const nav = useNavigate();
  const { tabs, ready, set } = useTabs();
  const [first] = useState<Tab>(() => ({ key: 'first', path, search }));
  const [limitHit, setLimitHit] = useState(false);
  const storageKey = `cargo-pilot.tabs.${site.owner}`;

  const here = tabId(path, search);
  const isHere = (tab: Tab) => idOf(tab) === here;
  const [asking, setAsking] = useState<Asking | null>(null);
  const known = site.isKnown(path);
  const allowed = known && site.isAllowed(path);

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
    setLimitHit(false);
    if (index >= 0 && !rest.includes(tabs[index]!)) {
      const next = tabs.slice(index).find((tab) => rest.includes(tab)) ?? rest.at(-1);
      nav.push(next ? next.path + next.search : site.home);
    }
    set(rest.length ? rest : [newTab(site.home)]);
  }

  /** Loads the data of this tab again and draws its screen anew. The other tabs stay as they are. */
  function refresh([key]: string[]) {
    const tab = tabs.find((other) => other.key === key);
    if (!tab || !site.isKnown(tab.path)) return;
    site.reload(tab);
    set(tabs.map((other) => (other === tab ? { ...tab, key: newTab(tab.path).key } : other)));
  }

  /** The same address in one more tab, beside the first, which is then shown. */
  function duplicate(tab: Tab) {
    if (tabs.length >= MAX_TABS) return setLimitHit(true);
    const copy = copyTab(tabs, tab);
    set(tabs.toSpliced(tabs.indexOf(tab) + 1, 0, copy));
    nav.push(copy.path + copy.search);
  }

  /** Asks first when text in one of these tabs would be lost. */
  function act(action: Asking['action'], chosen: Tab[]) {
    const keys = chosen.map((tab) => tab.key);
    const unsaved = chosen.filter((tab) => isUnsaved(tab.key));
    if (unsaved.length) setAsking({ action, keys, names: unsaved.map(title) });
    else (action === 'close' ? close : refresh)(keys);
  }

  // The address is ahead of the list for a moment.
  const shown = (ready ? tabs : allowed ? [first] : []).map((tab) => (isHere(tab) ? { ...tab, search } : tab));
  const kept = (tab: Tab) => tabs.find(({ key }) => key === tab.key) ?? tab;
  return (
    <>
      <TabStrip tabs={shown.map((tab) => ({ tab, id: idOf(tab), title: title(tab), active: isHere(tab) }))} onAct={act}
        onCopy={(tab) => duplicate(kept(tab))} onMove={(key, to) => set(moveTab(tabs, key, to))} />
      {limitHit && <div className="border-b border-border p-2"><Notice tone="error">{t('tabLimit', { max: MAX_TABS })}</Notice></div>}
      {missing && <div className="min-h-0 flex-1 overflow-auto p-6">{missing}</div>}
      {known && !allowed && !shown.some(isHere) && <div className="min-h-0 flex-1 overflow-auto p-6">{forbidden}</div>}
      {shown.map((tab) => (
        <TabPanel key={tab.key} place={{ key: tab.key, path: tab.path, search: tab.search, active: isHere(tab), screen: site.screen(tab.path) }}>{site.draw(tab)}</TabPanel>
      ))}
      <ConfirmDialog
        open={asking !== null}
        title={t(asking?.action === 'refresh' ? 'refreshTitle' : 'unsavedTitle')}
        text={t('unsavedText', { name: asking?.names.join(', ') ?? '' })}
        action={t(asking?.action === 'refresh' ? 'refreshAnyway' : 'discard')}
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          if (asking) (asking.action === 'close' ? close : refresh)(asking.keys);
          setAsking(null);
        }}
      />
    </>
  );
}

/** The screen scrolls; its dialogs and lists stand beside it, so they are not cut off, and are hidden with it. */
function TabPanel({ place: { key, path, search, active, screen }, children }: { place: Omit<TabPlace, 'popups'>; children: ReactNode }) {
  const [popups, setPopups] = useState<HTMLElement | null>(null);
  const place = useMemo(() => ({ key, path, search, active, popups, screen }), [key, path, search, active, popups, screen]);
  return (
    <section role="tabpanel" hidden={!active} className="relative min-h-0 flex-1">
      <TabContext value={place}><div className="h-full overflow-auto p-6">{children}</div></TabContext>
      <div ref={setPopups} data-popups />
    </section>
  );
}
