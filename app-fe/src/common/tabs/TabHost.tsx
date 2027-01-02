'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useInsertionEffect } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { Loading } from '@/common/components/feedback/Loading';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { noteScreen } from '@/common/failures/actions';
import { HomeContext } from '@/common/navigation/tab-context';
import { MAX_TABS, moveTab, type Tab } from '@/common/navigation/tabs';
import { LeaveQuestion } from './LeaveQuestion';
import { Renewal } from './Renewal';
import type { TabSite } from './site';
import { TabBody } from './TabBody';
import { TabBoundary } from './TabBoundary';
import { TabPanel } from './TabPanel';
import { TabStrip } from './TabStrip';
import { idOf, useOpenTabs } from './useOpenTabs';
import { useTabActions } from './useTabActions';

export type { TabSite } from './site';

type Props = {
  site: TabSite; path: string; search: string;
  /** What an unknown address shows. */
  missing: ReactNode;
  /** What an address shows that this user may not open. */
  forbidden?: ReactNode;
};

/**
 * The URL says which tab is active; the store only lists the open ones. Every open tab stays mounted and is
 * hidden, so what the user typed survives switching.
 */
export function TabHost({ site, path, search, missing, forbidden }: Props) {
  const t = useTranslations('tabs');
  const failures = useTranslations('failures');
  const known = site.isKnown(path);
  const allowed = known && site.isAllowed(path);

  // Before the first drawing is done: a screen that crashes in it is reported at once.
  useInsertionEffect(() => { if (allowed) noteScreen('open', path); }, [allowed, path]);

  const open = useOpenTabs(site, { path, search, allowed });
  const { tabs, set, shown, isHere } = open;
  const { title, act, agree, forget, asking, duplicate, isRenewing, renewing, old, drawAgain, noteCrash, openAgain } = useTabActions(site, open);
  // In an order of their own: a screen that changed its place in the page with its tab would fade in again and lose how far it was scrolled.
  const panels = shown.toSorted((a, b) => (a.key < b.key ? -1 : 1));
  const kept = (tab: Tab) => tabs.find(({ key }) => key === tab.key) ?? tab;
  return (
    <HomeContext value={site.home}>
      <TabStrip tabs={shown.map((tab) => ({ tab, id: idOf(tab), title: title(tab), active: isHere(tab) }))} onAct={act}
        onCopy={(tab) => duplicate(kept(tab))} onMove={(key, to) => set(moveTab(tabs, key, to))} />
      {open.limitHit && <div className="border-b border-border p-2"><Notice tone="error">{t('tabLimit', { max: MAX_TABS })}</Notice></div>}
      {missing && <div className="min-h-0 flex-1 overflow-auto p-6">{missing}</div>}
      {known && !allowed && !shown.some(isHere) && <div className="min-h-0 flex-1 overflow-auto p-6">{forbidden}</div>}
      {renewing.map((one) => <Renewal key={one.key} renewing={one} waits={one.left === path + search} around={site.around} onDone={(error) => drawAgain(one.key, error)} />)}
      {panels.map((tab) => (
        <TabPanel key={tab.key} place={{ key: tab.key, path: tab.path, search: tab.search, active: isHere(tab), screen: site.screen(tab.path) }}>
          {old?.key === tab.key && <div className="mb-4"><FailureNotice error={old.error} before={failures('notRefreshed')} /></div>}
          {isRenewing(tab) ? <Loading /> : <TabBoundary path={tab.path} onCrash={() => noteCrash(tab.key)} onAgain={() => openAgain(tab.key)}><TabBody tab={tab} draw={site.draw} /></TabBoundary>}
          <LeaveQuestion asking={asking.find(({ host }) => host === tab.key)} onCancel={() => forget(tab.key)} onConfirm={agree} />
        </TabPanel>
      ))}
    </HomeContext>
  );
}
