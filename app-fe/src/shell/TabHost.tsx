'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { matchRoute } from './routes';
import { MAX_TABS, newTab, type Tab, useTabs } from '@/common/tabs';
import type { AppContext } from '@/modules/platform/types';
import { cn } from '@/common/utils';
import { HomeScreen } from '@/modules/platform/HomeScreen';
import { PartnerForm } from '@/modules/master/partner/PartnerForm';
import { PartnerList } from '@/modules/master/partner/PartnerList';
import { AppLink, useNavigate } from '@/common/navigation';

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
  const allowed = route !== null && (route.program === null || context.programs.some((p) => p.code === route.program));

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
    // Only once, for the tab list this page started with.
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
      setLimitHit(false);
    } else {
      setLimitHit(true);
      nav.replace(tabs.at(-1)!.path);
    }
  }, [path, tabs, allowed, set, nav]);

  const title = (tab: Tab) => tab.title ?? context.programs.find((p) => p.code === matchRoute(tab.path)?.program)?.name ?? t('home');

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
      <div role="tablist" className="flex shrink-0 overflow-x-auto border-b border-line bg-surface">
        {shown.map((tab) => (
          <div key={tab.key} className={cn('flex items-center border-r border-line', tab.path === path && 'bg-white font-medium')}>
            <AppLink role="tab" aria-selected={tab.path === path} href={tab.path} className="whitespace-nowrap py-2 pl-3 pr-1">{title(tab)}</AppLink>
            <button type="button" aria-label={t('closeTab', { name: title(tab) })} onClick={() => close(tab)} className="mr-1 rounded px-1.5 text-muted hover:bg-line">×</button>
          </div>
        ))}
      </div>
      {limitHit && <p role="alert" className="border-b border-line p-3 text-danger">{t('tabLimit', { max: MAX_TABS })}</p>}
      {route && !allowed && <p role="alert" className="p-6">{t('forbidden')}</p>}
      {shown.map((tab) => (
        <section key={tab.key} role="tabpanel" hidden={tab.path !== path} className="min-h-0 flex-1 overflow-auto p-6">
          <Screen tab={tab} context={context} />
        </section>
      ))}
    </>
  );
}

function Screen({ tab, context }: { tab: Tab; context: AppContext }) {
  const route = matchRoute(tab.path);
  const canWrite = context.permissions.includes('partner:write');
  switch (route?.screen) {
    case 'home': return <HomeScreen name={context.displayName} />;
    case 'partnerList': return <PartnerList canWrite={canWrite} />;
    case 'partnerForm': return <PartnerForm id={route.id!} tabKey={tab.key} canWrite={canWrite} />;
    default: return null;
  }
}
