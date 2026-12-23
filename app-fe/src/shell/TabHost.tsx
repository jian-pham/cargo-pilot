'use client';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { AppLink, useNavigate } from '@/common/navigation/links';
import { MAX_TABS, newTab, type Tab, useTabs } from '@/common/navigation/tabs';
import { Button } from '@/common/ui/button';
import type { AppContext } from '@/modules/platform/types';
import { matchRoute } from './routes';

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

  const route = matchRoute(path);
  const allowed = route !== null && (route.screen.program === null || context.programs.some((p) => p.code === route.screen.program));

  // The saved list is read after hydration: the server cannot know it.
  useEffect(() => {
    let saved: Tab[] = [];
    try {
      saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]') as Tab[];
    } catch { /* unreadable: start empty */ }
    // Fresh keys: a tab saved by an earlier page load may carry the same key as this load's first tab.
    saved = saved.filter((tab) => matchRoute(tab.path)).map((tab) => ({ ...tab, key: newTab(tab.path).key }));
    const match = saved.find((tab) => tab.path === first.path);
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
    if (tabs.some((tab) => tab.path === path)) {
      if (tabs.some((tab) => tab.path === path && tab.search !== search)) set(tabs.map((tab) => (tab.path === path ? { ...tab, search } : tab)));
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
  }, [path, search, tabs, ready, allowed, set, nav]);

  const title = (tab: Tab) => tab.title ?? context.programs.find((p) => p.code === matchRoute(tab.path)?.screen.program)?.name ?? t('home');

  function close(tab: Tab) {
    const index = tabs.indexOf(tab);
    const rest = tabs.filter((other) => other !== tab);
    setLimitHit(false);
    if (tab.path === path) {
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
          <div key={tab.key} className={cn('relative flex h-9 shrink-0 items-center border-r border-border', tab.path === path
            ? 'bg-background text-selected-foreground before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-current'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground')}>
            <AppLink role="tab" aria-selected={tab.path === path} href={tab.path + tab.search} data-testid={`tab-${tab.path || 'HOME'}`} className="
              max-w-56 truncate py-2 pr-1 pl-3 font-medium
              focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
            ">{title(tab)}</AppLink>
            <Button variant="ghost" size="icon-xs" className="mr-1" aria-label={t('closeTab', { name: title(tab) })} onClick={() => close(tab)}><XIcon aria-hidden /></Button>
          </div>
        ))}
      </div>
      {limitHit && <div className="border-b border-border p-2"><Notice tone="error">{t('tabLimit', { max: MAX_TABS })}</Notice></div>}
      {route && !allowed && <div className="p-6"><Notice tone="error">{t('forbidden')}</Notice></div>}
      {shown.map((tab) => (
        <section key={tab.key} role="tabpanel" hidden={tab.path !== path} className="min-h-0 flex-1 overflow-auto p-6">
          <TabScreen tab={tab} search={tab.path === path ? search : tab.search} permissions={context.permissions} />
        </section>
      ))}
    </>
  );
}

function TabScreen({ tab, search, permissions }: { tab: Tab; search: string; permissions: string[] }) {
  const route = matchRoute(tab.path);
  if (!route) return null;
  // The same component for PARTNER_new and PARTNER_5, so saving a new record does not mount the form again.
  const { component: Component, write } = route.screen;
  return <Component id={route.id} search={search} tabKey={tab.key} canWrite={write !== undefined && permissions.includes(write)} />;
}
