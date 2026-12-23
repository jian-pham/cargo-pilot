import type { Fetcher } from '@/common/api/types';
import type { Screen } from '@/common/navigation/screen';
import { masterScreens } from '@/modules/master/screens';
import { contextQuery } from '@/modules/platform/queries';
import { platformScreens } from '@/modules/platform/screens';

/** Every screen of the app. A new module adds its list here; a new screen is added in its module only. */
const screens: Screen[] = [
  ...platformScreens,
  ...masterScreens,
];

export type Route = { screen: Screen; id: string };

/** Which path is which screen, for the server and the browser. null is a 404. */
export function matchRoute(path: string): Route | null {
  for (const screen of screens) {
    const match = screen.path.exec(path);
    if (match) return { screen, id: match[1] ?? '' };
  }
  return null;
}

/** What the server loads before the first HTML: the shell's own data and the screen's. */
export const queriesFor = (route: Route | null, get: Fetcher) => [contextQuery(get), ...(route?.screen.queries?.(get, route.id) ?? [])];
