import type { Fetcher } from '@/common/api/types';
import { parseTab } from '@/common/navigation/address';
import type { Page } from '@/common/navigation/page';
import { HomeScreen } from '@/modules/platform/HomeScreen';
import { contextQuery } from '@/modules/platform/queries';
import { NotBuilt } from './NotBuilt';
import { PAGES, RECORD_PAGES } from './pages';

/** For any signed-in user, and without a code. */
const HOME: Page = { component: HomeScreen, open: true };
const NOT_BUILT: Page = { component: NotBuilt };

const find = (pages: Record<string, Page>, code: string) => (Object.hasOwn(pages, code) ? pages[code] : undefined);

/** Whether we have a page for a program. The menu also lists those that are still to come. */
export const isBuilt = (code: string) => find(PAGES, code) !== undefined;

/** The form of a code (ADR 0025). Whether there is such a program, only the backend knows. */
const CODE = /^[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(_0\d\d)?$/;

/** `code` is empty for the home page, `id` for a list. */
export type Route = { code: string; id: string; page: Page };

/** Which {tab} of the address is which page, for the server and the browser. null is a 404. */
export function matchRoute(tab: string): Route | null {
  if (tab === '') return { code: '', id: '', page: HOME };
  const target = parseTab(tab);
  if (!target) return null;
  const { code, id } = target;
  const page = find(id === '' ? PAGES : RECORD_PAGES, code) ?? (id === '' && CODE.test(code) ? NOT_BUILT : undefined);
  return page ? { code, id, page } : null;
}

/** What the server loads before the first HTML: the shell's own data and the page's. */
export const queriesFor = (route: Route | null, search: string, get: Fetcher) => [contextQuery(get), ...(route?.page.queries?.(get, route.id, search) ?? [])];
