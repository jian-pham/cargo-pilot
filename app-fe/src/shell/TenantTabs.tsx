'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { api } from '@/common/api/client';
import { parseTab } from '@/common/navigation/address';
import type { Tab } from '@/common/navigation/tabs';
import { TabHost, type TabSite } from '@/common/tabs/TabHost';
import type { AppContext, Program } from '@/modules/platform/types';
import { ForbiddenScreen } from './Missing';
import { matchRoute } from './routes';

/** The screens of the modules in tabs, each as far as this user may use it. */
export function TenantTabs({ context, ...address }: { context: AppContext; path: string; search: string; missing: ReactNode }) {
  const t = useTranslations('shell');
  const client = useQueryClient();
  const programOf = (code: string | null) => context.programs.find((p) => p.code === code);
  const site: TabSite = {
    owner: `${context.tenant}/${context.loginId}`,
    home: '',
    isKnown: (path) => matchRoute(path) !== null,
    isAllowed: (path) => {
      const screen = matchRoute(path)?.screen;
      return !!screen && (screen.program === null || !!screen.open || !!programOf(screen.program));
    },
    title: (tab) => {
      const screen = matchRoute(tab.path)?.screen;
      return tab.title ?? (screen?.title ? t(screen.title) : programOf(screen?.program ?? null)?.name ?? (tab.path || t('home')));
    },
    screen: (path) => parseTab(path)?.code ?? null,
    reload: (tab) => {
      const route = matchRoute(tab.path);
      for (const { queryKey } of route?.screen.queries?.(api.get, route.id, tab.search) ?? []) void client.resetQueries({ queryKey, exact: true });
    },
    draw: (tab) => <TabScreen tab={tab} programs={context.programs} />,
  };
  return <TabHost site={site} forbidden={<ForbiddenScreen />} {...address} />;
}

function TabScreen({ tab, programs }: { tab: Tab; programs: Program[] }) {
  const route = matchRoute(tab.path);
  const program = programs.find(({ code }) => code === route?.screen.program);
  // A right can be taken away while the tab is open.
  if (!route) return null;
  if (route.screen.program !== null && !route.screen.open && !program) return <ForbiddenScreen />;
  // The same component for ADM_ORG_ROL_new and ADM_ORG_ROL_5, so saving a new record does not mount the form again.
  const { component: Component } = route.screen;
  return <Component id={route.id} search={tab.search} tabKey={tab.key} can={(control) => program?.controls.some(({ code }) => code === control) ?? false} />;
}
