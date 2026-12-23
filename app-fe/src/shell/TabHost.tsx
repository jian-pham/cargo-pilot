'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { matchRoute } from './routes';
import { MAX_TABS, newTab, type Tab, useTabs } from '@/common/navigation/tabs';
import type { AppContext } from '@/modules/platform/types';
import { cn } from '@/common/ui/cn';
import { AppLink, useNavigate } from '@/common/navigation/links';

/**
 * The URL says which tab is active; the store only lists the open ones. Every open tab stays mounted and is
 * hidden, so what the user typed survives switching.
 */
export function TabHost({ context, path }: { context: AppContext; path: string }) {
  const t = useTranslations('shell');
  const nav = useNavigate();
  const { tabs, set } = useTabs();
  const [first] = useState<Tab>(() => ({ key: 'first', path }));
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
    saved = saved.map((tab) => ({ ...tab, key: newTab(tab.path).key }));
    const match = saved.find((tab) => tab.path === first.path);
    set(match ? saved.map((tab) => (tab === match ? { ...tab, key: first.key } : tab)) : [...saved.slice(0, MAX_TABS - 1), ...(allowed ? [first] : [])]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only once, for the tab list this page started with
  }, []);

  useEffect(() => {
    if (tabs.length) sessionStorage.setItem(storageKey, JSON.stringify(tabs));
  }, [tabs, storageKey]);

  // Only a changed address opens a tab. Saving a new record or closing a tab changes the list just before
  // the address follows; reacting to the list would open the old address again.
  const handledPath = useRef<string | null>(null);
  useEffect(() => {
    if (!tabs.length || handledPath.current === path) return;
    handledPath.current = path;
    if (!allowed || tabs.some((tab) => tab.path === path)) return;
    if (tabs.length < MAX_TABS) {
      set([...tabs, newTab(path)]);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is outside React (Back, a typed link); its effect on the tabs is known only here
      setLimitHit(false);
    } else {
      setLimitHit(true);
      nav.replace(tabs.at(-1)!.path);
    }
  }, [path, tabs, allowed, set, nav]);

  const title = (tab: Tab) => tab.title ?? context.programs.find((p) => p.code === matchRoute(tab.path)?.screen.program)?.name ?? t('home');

  function close(tab: Tab) {
    const index = tabs.indexOf(tab);
    const rest = tabs.filter((other) => other !== tab);
    setLimitHit(false);
    if (tab.path === path) {
      const next = rest[Math.min(index, rest.length - 1)];
      nav.push(next?.path ?? '/');
    }
    set(rest.length ? rest : [newTab('/')]);
  }

  const shown = tabs.length ? tabs : allowed ? [first] : [];
  return (
    <>
      <div role="tablist" className="flex shrink-0 overflow-x-auto border-b border-border bg-sunken">
        {shown.map((tab) => (
          <div key={tab.key} className={cn('flex items-center border-r border-border', tab.path === path && 'bg-background font-medium')}>
            <AppLink role="tab" aria-selected={tab.path === path} href={tab.path} className="py-2 pr-1 pl-3 whitespace-nowrap">{title(tab)}</AppLink>
            <button type="button" aria-label={t('closeTab', { name: title(tab) })} onClick={() => close(tab)} className="
              mr-1 rounded-sm px-1.5 text-muted-foreground
              hover:bg-accent
            ">×</button>
          </div>
        ))}
      </div>
      {limitHit && <p role="alert" className="border-b border-border p-3 text-destructive">{t('tabLimit', { max: MAX_TABS })}</p>}
      {route && !allowed && <p role="alert" className="p-6">{t('forbidden')}</p>}
      {shown.map((tab) => (
        <section key={tab.key} role="tabpanel" hidden={tab.path !== path} className="min-h-0 flex-1 overflow-auto p-6">
          <TabScreen tab={tab} permissions={context.permissions} />
        </section>
      ))}
    </>
  );
}

function TabScreen({ tab, permissions }: { tab: Tab; permissions: string[] }) {
  const route = matchRoute(tab.path);
  if (!route) return null;
  // The same component for /partners/new and /partners/5, so saving a new record does not mount the form again.
  const { component: Component, write } = route.screen;
  return <Component id={route.id} tabKey={tab.key} canWrite={write !== undefined && permissions.includes(write)} />;
}
