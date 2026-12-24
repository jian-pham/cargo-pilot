'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/common/api/client';
import { Notice } from '@/common/components/Notice';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { parseTab, tabId } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { TabContext } from '@/common/navigation/tab-context';
import { MAX_TABS, moveTab, newTab, type Tab, useTabs } from '@/common/navigation/tabs';
import { isUnsaved } from '@/common/navigation/unsaved';
import type { AppContext, Program } from '@/modules/platform/types';
import { ForbiddenScreen } from './Missing';
import { matchRoute } from './routes';
import { TabStrip } from './TabStrip';

/** What waits for an answer, and the names of the tabs with text that is not saved. */
type Asking = { action: 'close' | 'refresh'; keys: string[]; names: string[] };

const idOf = (tab: Tab) => tabId(tab.path, tab.search);

/**
 * The URL says which tab is active; the store only lists the open ones. Every open tab stays mounted and is
 * hidden, so what the user typed survives switching.
 */
export function TabHost({ context, path, search, missing }: { context: AppContext; path: string; search: string; missing: ReactNode }) {
  const t = useTranslations('shell');
  const nav = useNavigate();
  const { tabs, ready, set } = useTabs();
  const [first] = useState<Tab>(() => ({ key: 'first', path, search }));
  const [limitHit, setLimitHit] = useState(false);
  const storageKey = `cargo-pilot.tabs.${context.tenant}/${context.loginId}`;

  const here = tabId(path, search);
  const isHere = (tab: Tab) => idOf(tab) === here;
  const [asking, setAsking] = useState<Asking | null>(null);
  const client = useQueryClient();
  const route = matchRoute(path);
  const programOf = (code: string | null) => context.programs.find((p) => p.code === code);
  const allowed = route !== null && (route.screen.program === null || !!route.screen.open || !!programOf(route.screen.program));

  // The saved list is read after hydration: the server cannot know it.
  useEffect(() => {
    let saved: Tab[] = [];
    try {
      saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]') as Tab[];
    } catch { /* unreadable: start empty */ }
    // Fresh keys: a tab saved by an earlier page load may carry the same key as this load's first tab.
    saved = saved.filter((tab) => matchRoute(tab.path)).map((tab) => ({ ...tab, key: newTab(tab.path).key }));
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
      const last = tabs.at(-1)!;
      nav.replace(last.path + last.search);
    }
  }, [path, search, here, tabs, ready, allowed, set, nav]);

  function title(tab: Tab) {
    const screen = matchRoute(tab.path)?.screen;
    return tab.title ?? (screen?.title ? t(screen.title) : programOf(screen?.program ?? null)?.name ?? (idOf(tab) || t('home')));
  }

  function close(keys: string[]) {
    // By key: while the question was open, a tab may have been replaced by a renamed one.
    const rest = tabs.filter((tab) => !keys.includes(tab.key));
    const index = tabs.findIndex(isHere);
    setLimitHit(false);
    if (index >= 0 && !rest.includes(tabs[index]!)) {
      const next = tabs.slice(index).find((tab) => rest.includes(tab)) ?? rest.at(-1);
      nav.push(next ? next.path + next.search : '');
    }
    set(rest.length ? rest : [newTab('')]);
  }

  /** Loads the data of this tab again and draws its screen anew. The other tabs stay as they are. */
  function refresh([key]: string[]) {
    const tab = tabs.find((other) => other.key === key);
    const at = tab && matchRoute(tab.path);
    if (!at) return;
    for (const { queryKey } of at.screen.queries?.(api.get, at.id, tab.search) ?? []) void client.resetQueries({ queryKey, exact: true });
    set(tabs.map((other) => (other === tab ? { ...tab, key: newTab(tab.path).key } : other)));
  }

  /** Asks first when text in one of these tabs would be lost. */
  function act(action: Asking['action'], chosen: Tab[]) {
    const keys = chosen.map((tab) => tab.key);
    const unsaved = chosen.filter((tab) => isUnsaved(tab.key));
    if (unsaved.length) setAsking({ action, keys, names: unsaved.map(title) });
    else (action === 'close' ? close : refresh)(keys);
  }

  const shown = ready ? tabs : allowed ? [first] : [];
  return (
    <>
      <TabStrip tabs={shown.map((tab) => ({ tab, id: idOf(tab), title: title(tab), active: isHere(tab) }))} onAct={act}
        onMove={(key, to) => set(moveTab(tabs, key, to))} />
      {limitHit && <div className="border-b border-border p-2"><Notice tone="error">{t('tabLimit', { max: MAX_TABS })}</Notice></div>}
      {missing && <div className="min-h-0 flex-1 overflow-auto p-6">{missing}</div>}
      {route && !allowed && !shown.some(isHere) && <div className="min-h-0 flex-1 overflow-auto p-6"><ForbiddenScreen /></div>}
      {shown.map((tab) => (
        <TabPanel key={tab.key} tabKey={tab.key} active={isHere(tab)} screen={parseTab(tab.path)?.code ?? null}>
          <TabScreen tab={tab} search={isHere(tab) ? search : tab.search} programs={context.programs} />
        </TabPanel>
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
function TabPanel({ tabKey, active, screen, children }: { tabKey: string; active: boolean; screen: string | null; children: ReactNode }) {
  const [popups, setPopups] = useState<HTMLElement | null>(null);
  const place = useMemo(() => ({ key: tabKey, active, popups, screen }), [tabKey, active, popups, screen]);
  return (
    <section role="tabpanel" hidden={!active} className="relative min-h-0 flex-1">
      <TabContext value={place}><div className="h-full overflow-auto p-6">{children}</div></TabContext>
      <div ref={setPopups} data-popups />
    </section>
  );
}

function TabScreen({ tab, search, programs }: { tab: Tab; search: string; programs: Program[] }) {
  const route = matchRoute(tab.path);
  const program = programs.find(({ code }) => code === route?.screen.program);
  // A right can be taken away while the tab is open.
  if (!route) return null;
  if (route.screen.program !== null && !route.screen.open && !program) return <ForbiddenScreen />;
  // The same component for ADM_ORG_ROL_new and ADM_ORG_ROL_5, so saving a new record does not mount the form again.
  const { component: Component } = route.screen;
  return <Component id={route.id} search={search} tabKey={tab.key} can={(control) => program?.controls.some(({ code }) => code === control) ?? false} />;
}
