'use client';
import type { ScreenButton } from '@/common/buttons/types';
import type { Tab } from '@/common/navigation/tabs';
import type { Program } from '@/modules/platform/types';
import { CompanyScreen } from './CompanyScreen';
import { ForbiddenScreen, UnknownScreen } from './Missing';
import { matchRoute } from './routes';

const NO_BUTTONS: ScreenButton[] = [];

/** The page of a tab, with what this user may do on it. */
export function TabScreen({ tab, programs }: { tab: Tab; programs: Program[] }) {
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
