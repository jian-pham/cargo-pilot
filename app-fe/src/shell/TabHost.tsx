'use client';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { tabId } from '@/common/navigation/address';
import { AppLink, useNavigate } from '@/common/navigation/links';
import { TabContext } from '@/common/navigation/tab-context';
import { MAX_TABS, newTab, type Tab, useTabs } from '@/common/navigation/tabs';
import { isUnsaved } from '@/common/navigation/unsaved';
import { Button } from '@/common/ui/button';
import type { AppContext } from '@/modules/platform/types';
import { matchRoute } from './routes';

const idOf = (tab: Tab) => tabId(tab.path, tab.search);

/**
 * The URL says which tab is active; the store only lists the open ones. Every open tab stays mounted and is
 * hidden, so what the user typed survives switching.
 */
export function TabHost({ context, path, search }: { context: AppContext; path: string; search: string }) {
  const t = useTranslations('shell');
  const nav = useNavigate();
  const { tabs, ready, set } = useTabs();
  const [first] = useState<Tab>(() => ({ key: 'first', path, search }));
  const [limitHit, setLimitHit] = useState(false);
  const storageKey = `cargo-pilot.tabs.${context.tenant}/${context.loginId}`;

  const here = tabId(path, search);
  const isHere = (tab: Tab) => idOf(tab) === here;
  const [closing, setClosing] = useState<Tab | null>(null);
  const route = matchRoute(path);
  const allowed = route !== null && (route.screen.program === null || route.screen.open || context.programs.some((p) => p.code === route.screen.program));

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

  const title = (tab: Tab) => tab.title ?? context.programs.find((p) => p.code === matchRoute(tab.path)?.screen.program)?.name ?? (idOf(tab) || t('home'));

  function close(tab: Tab) {
    // By key: while the question was open, the tab may have been replaced by a renamed one.
    const index = tabs.findIndex((other) => other.key === tab.key);
    const rest = tabs.filter((other) => other.key !== tab.key);
    setLimitHit(false);
    if (isHere(tab)) {
      const next = rest[Math.min(index, rest.length - 1)];
      nav.push(next ? next.path + next.search : '');
    }
    set(rest.length ? rest : [newTab('')]);
  }

  const shown = ready ? tabs : allowed ? [first] : [];
  return (
    <>
      <div role="tablist" className="flex shrink-0 overflow-x-auto border-b border-border bg-sunken">
        {shown.map((tab) => (
          <div key={tab.key} className={cn('relative flex h-9 shrink-0 items-center border-r border-border', isHere(tab)
            ? 'bg-background text-selected-foreground before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-current'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground')}>
            <AppLink role="tab" aria-selected={isHere(tab)} href={tab.path + tab.search} data-testid={`tab-${idOf(tab) || 'HOME'}`} className="
              max-w-56 truncate py-2 pr-1 pl-3 font-medium
              focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
            ">{title(tab)}</AppLink>
            <Button variant="ghost" size="icon-xs" className="mr-1" aria-label={t('closeTab', { name: title(tab) })} onClick={() => (isUnsaved(tab.key) ? setClosing(tab) : close(tab))}><XIcon aria-hidden /></Button>
          </div>
        ))}
      </div>
      {limitHit && <div className="border-b border-border p-2"><Notice tone="error">{t('tabLimit', { max: MAX_TABS })}</Notice></div>}
      {route && !allowed && <div className="p-6"><Notice tone="error">{t('forbidden')}</Notice></div>}
      {shown.map((tab) => (
        <TabPanel key={tab.key} tabKey={tab.key} active={isHere(tab)}>
          <TabScreen tab={tab} search={isHere(tab) ? search : tab.search} permissions={context.permissions} />
        </TabPanel>
      ))}
      <ConfirmDialog
        open={closing !== null}
        title={t('unsavedTitle')}
        text={t('unsavedText', { name: closing ? title(closing) : '' })}
        action={t('discard')}
        onCancel={() => setClosing(null)}
        onConfirm={() => {
          if (closing) close(closing);
          setClosing(null);
        }}
      />
    </>
  );
}

/** The screen scrolls; its dialogs and lists stand beside it, so they are not cut off, and are hidden with it. */
function TabPanel({ tabKey, active, children }: { tabKey: string; active: boolean; children: ReactNode }) {
  const [popups, setPopups] = useState<HTMLElement | null>(null);
  const place = useMemo(() => ({ key: tabKey, active, popups }), [tabKey, active, popups]);
  return (
    <section role="tabpanel" hidden={!active} className="relative min-h-0 flex-1">
      <TabContext value={place}><div className="h-full overflow-auto p-6">{children}</div></TabContext>
      <div ref={setPopups} data-popups />
    </section>
  );
}

function TabScreen({ tab, search, permissions }: { tab: Tab; search: string; permissions: string[] }) {
  const route = matchRoute(tab.path);
  if (!route) return null;
  // The same component for PARTNER_new and PARTNER_5, so saving a new record does not mount the form again.
  const { component: Component, write } = route.screen;
  return <Component id={route.id} search={search} tabKey={tab.key} canWrite={write !== undefined && permissions.includes(write)} />;
}
