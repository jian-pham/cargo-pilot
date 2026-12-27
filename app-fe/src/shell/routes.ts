import type { Fetcher } from '@/common/api/types';
import { parseTab, shownCode } from '@/common/navigation/address';
import type { Page } from '@/common/navigation/page';
import { HomeScreen } from '@/modules/platform/HomeScreen';
import type { Program } from '@/modules/platform/types';
import { OWN_PAGES, OWN_RECORD_PAGES, PAGES, RECORD_PAGES } from './pages';

/** For any signed-in user, and without a code. */
const HOME: Page = { component: HomeScreen, open: true };

const find = (pages: Record<string, Page>, name: string | null | undefined) => (name && Object.hasOwn(pages, name) ? pages[name] : undefined);

/** Whether there is a page for this entry of the menu. The menu also lists those that are still to come. */
export const hasPage = (program: Program) => (find(OWN_PAGES, program.code) ?? find(PAGES, shownCode(program))) !== undefined;

/** The form of a code (ADR 0025). Whether there is such a program, only the backend knows. */
const CODE = /^[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(_0\d\d)?$/;

/** `code` is empty for the home page, `id` for a list. Without a `page` the program has none that we know, or is not one of this user. */
export type Route = { code: string; id: string; page?: Page };

/** Which {tab} of the address is which page, for the server and the browser, with the programs of this user. null is no address of ours. */
export function matchRoute(tab: string, programs: Program[] = []): Route | null {
  if (tab === '') return { code: '', id: '', page: HOME };
  const target = parseTab(tab);
  if (!target) return null;
  const { code, id } = target;
  const own = find(id === '' ? OWN_PAGES : OWN_RECORD_PAGES, code);
  if (own) return { code, id, page: own };
  if (!CODE.test(code)) return null;
  const program = programs.find((one) => one.code === code);
  return { code, id, page: find(id === '' ? PAGES : RECORD_PAGES, program && shownCode(program)) };
}

/** Whether the answer is 404: no address of ours, or a program of this user without a page. */
export const isMissing = (route: Route | null, programs: Program[]) => !route || (!route.page && programs.some(({ code }) => code === route.code));

/** What the server loads for the page before the first HTML. */
export const queriesFor = (route: Route | null, search: string, get: Fetcher) => route?.page?.queries?.(get, route.id, search) ?? [];
