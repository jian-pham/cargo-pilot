import type { Fetcher } from '@/common/api/types';
import { parseTab } from '@/common/navigation/address';
import type { Screen } from '@/common/navigation/screen';
import { masterScreens } from '@/modules/master/screens';
import { contextQuery } from '@/modules/platform/queries';
import { platformScreens } from '@/modules/platform/screens';
import { NotBuilt } from './NotBuilt';
import { trialScreens } from './trial/screens';

/** Every screen of the app. A new module adds its list here; a new screen is added in its module only. */
const screens: Screen[] = [
  ...platformScreens,
  ...masterScreens,
  ...trialScreens,
];

/** Whether we have a screen for a program. The menu also lists those that are still to come. */
export const isBuilt = (code: string) => screens.some((screen) => screen.program === code);

/** The form of a code (ADR 0025). Whether there is such a program, only the backend knows. */
const CODE = /^[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(_0\d\d)?$/;

export type Route = { screen: Screen; id: string };

/** Which {tab} of the address is which screen, for the server and the browser. null is a 404. */
export function matchRoute(tab: string): Route | null {
  const target = tab === '' ? { code: null, id: '' } : parseTab(tab);
  const screen = target && screens.find((s) => s.program === target.code && !!s.record === (target.id !== ''));
  if (screen) return { screen, id: target.id };
  return target?.code && target.id === '' && CODE.test(target.code) ? { screen: { program: target.code, component: NotBuilt }, id: '' } : null;
}

/** What the server loads before the first HTML: the shell's own data and the screen's. */
export const queriesFor = (route: Route | null, search: string, get: Fetcher) => [contextQuery(get), ...(route?.screen.queries?.(get, route.id, search) ?? [])];
