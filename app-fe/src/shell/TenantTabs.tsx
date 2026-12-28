'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback } from 'react';
import { api } from '@/common/api/client';
import type { ScreenButton } from '@/common/buttons/types';
import { parseTab } from '@/common/navigation/address';
import { CanSetUpProvider } from '@/common/settings/setup';
import type { Tab } from '@/common/navigation/tabs';
import { TabHost, type TabSite } from '@/common/tabs/TabHost';
import type { AppContext, Program } from '@/modules/platform/types';
import { CompanyScreen } from './CompanyScreen';
import { ForbiddenScreen, UnknownScreen } from './Missing';
import { matchRoute } from './routes';

const NO_BUTTONS: ScreenButton[] = [];

/** Whether this user may set up the screen: with the rights of the options, and to open the screen itself. The backend checks again. */
function canSetUp(code: string, programs: Program[]) {
  const controls = programs.find((p) => p.code === 'ADM_SYS_OPT')?.controls.map((control) => control.code) ?? [];
  return controls.includes('option:read') && controls.includes('option:write') && programs.some((p) => p.code === code) && matchRoute(code, programs)?.page?.names !== undefined;
}

/** The screens of the modules in tabs, each as far as this user may use it. */
export function TenantTabs({ context, ...address }: { context: AppContext; path: string; search: string; missing: ReactNode }) {
  const t = useTranslations('shell');
  const client = useQueryClient();
  const { programs } = context;
  const mayBeSetUp = useCallback((code: string) => canSetUp(code, programs), [programs]);
  const programOf = (code: string | undefined) => context.programs.find((p) => p.code === code);
  const site: TabSite = {
    owner: `${context.tenant}/${context.loginId}`,
    home: '',
    isKnown: (path) => matchRoute(path) !== null,
    isAllowed: (path) => {
      const route = matchRoute(path);
      return !!route && (!!route.page?.open || !!programOf(route.code));
    },
    title: (tab) => {
      const route = matchRoute(tab.path);
      return tab.title ?? (route?.page?.title ? t(route.page.title) : programOf(route?.code)?.name ?? (tab.path || t('home')));
    },
    screen: (path) => parseTab(path)?.code ?? null,
    reload: (tab) => {
      const route = matchRoute(tab.path, context.programs);
      for (const { queryKey } of route?.page?.queries?.(api.get, route.id, tab.search) ?? []) void client.resetQueries({ queryKey, exact: true });
    },
    draw: (tab) => <TabScreen tab={tab} programs={context.programs} />,
  };
  return <CanSetUpProvider value={mayBeSetUp}><TabHost site={site} forbidden={<ForbiddenScreen />} {...address} /></CanSetUpProvider>;
}

function TabScreen({ tab, programs }: { tab: Tab; programs: Program[] }) {
  const route = matchRoute(tab.path, programs);
  const program = programs.find(({ code }) => code === route?.code);
  // A right can be taken away while the tab is open.
  if (!route) return null;
  if (!route.page?.open && !program) return <ForbiddenScreen />;
  if (!route.page) return <UnknownScreen />;
  // The same component for ADM_ORG_ROL_new and ADM_ORG_ROL_5, so saving a new record does not mount the form again.
  const { component: Component, names } = route.page;
  const draw = (search: string, inSetup = false) => (
    <Component id={route.id} search={search} tabKey={tab.key} can={(control) => program?.controls.some(({ code }) => code === control) ?? false} buttons={inSetup ? NO_BUTTONS : program?.buttons ?? NO_BUTTONS} />
  );
  return names ? <CompanyScreen tab={tab} code={route.code} title={program?.name ?? ''} page={{ ...route.page, names }} draw={draw} /> : draw(tab.search);
}
