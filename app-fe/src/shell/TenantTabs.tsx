'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback } from 'react';
import { api } from '@/common/api/client';
import { parseTab } from '@/common/navigation/address';
import type { Tab } from '@/common/navigation/tabs';
import { CanSetUpProvider } from '@/common/settings/setup';
import { TabHost, type TabSite } from '@/common/tabs/TabHost';
import { contextQuery } from '@/modules/platform/queries';
import type { AppContext, Program } from '@/modules/platform/types';
import { ForbiddenScreen } from './Missing';
import { matchRoute } from './routes';
import { TabScreen } from './TabScreen';

/** The programs of this user with their names, rights and buttons, and with them the menu. */
const AROUND = [contextQuery(api.get).queryKey];

/** Whether this user may set up the screen: with the rights of the options, and to open the screen itself. The backend checks again. */
function canSetUp(code: string, programs: Program[]) {
  const controls = programs.find((p) => p.code === 'ADM_SYS_OPT')?.controls.map((control) => control.code) ?? [];
  return controls.includes('option:read') && controls.includes('option:write') && programs.some((p) => p.code === code) && matchRoute(code, programs)?.page?.names !== undefined;
}

/** The screens of the modules in tabs, each as far as this user may use it. */
export function TenantTabs({ context, ...address }: { context: AppContext; path: string; search: string; missing: ReactNode }) {
  const t = useTranslations('shell');
  const { programs } = context;
  const mayBeSetUp = useCallback((code: string) => canSetUp(code, programs), [programs]);
  const draw = useCallback((tab: Tab) => <TabScreen tab={tab} programs={programs} />, [programs]);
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
    around: AROUND,
    draw,
  };
  return <CanSetUpProvider value={mayBeSetUp}><TabHost site={site} forbidden={<ForbiddenScreen />} {...address} /></CanSetUpProvider>;
}
