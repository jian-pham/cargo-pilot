import type { Fetcher } from '@/common/api/types';
import { parseTab } from '@/common/navigation/address';
import type { Screen } from '@/common/navigation/screen';
import { masterScreens } from '@/modules/master/screens';
import { contextQuery } from '@/modules/platform/queries';
import { platformScreens } from '@/modules/platform/screens';
import { trialScreens } from './trial/screens';

/** Every screen of the app. A new module adds its list here; a new screen is added in its module only. */
const screens: Screen[] = [
  ...platformScreens,
  ...masterScreens,
  ...trialScreens,
];

export type Route = { screen: Screen; id: string };

/** Which {tab} of the address is which screen, for the server and the browser. null is a 404. */
export function matchRoute(tab: string): Route | null {
  const target = tab === '' ? { code: null, id: '' } : parseTab(tab);
  const screen = target && screens.find((s) => s.program === target.code && !!s.record === (target.id !== ''));
  return screen ? { screen, id: target.id } : null;
}

/** What the server loads before the first HTML: the shell's own data and the screen's. */
export const queriesFor = (route: Route | null, search: string, get: Fetcher) => [contextQuery(get), ...(route?.screen.queries?.(get, route.id, search) ?? [])];
