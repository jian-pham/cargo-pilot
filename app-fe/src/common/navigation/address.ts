/**
 * The whole form of an address, for the proxy, the server and the browser:
 *
 *   /u/{account}/{language}/{url}?{search}      /u/0/vi/partners?q=blue&page=2
 *
 * Nothing else may know it. Inside the app a target is only `{tab}?{search}`, with the code of the program: `MDM_CMP_PTN?q=blue`. The home
 * screen is the empty string.
 */
import { parseNth, withNth } from './search';

/**
 * Those that the pages have texts for, the default first. The backend's configuration has the list that counts (ADR 0029): it is asked
 * with `useLanguages`. An address is read before any call, so this one stays; scripts/spec-check.mjs compares the two.
 */
export const LANGUAGES = ['en', 'vi'] as const;
export type Language = (typeof LANGUAGES)[number];
/** Each in its own language, so that its speakers find it. */
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', vi: 'Tiếng Việt' };
/** Remembers the last choice, for the sign-in page and for an address without a language. The address wins over it. */
export const LANGUAGE_COOKIE = 'locale';

export const parseLanguage = (value: string | undefined): Language | null => LANGUAGES.find((known) => known === value) ?? null;

// {tab}. Only these two functions build and read it.

/** `MDM_CMP_PTN` is the list, `MDM_CMP_PTN_5` a record, `MDM_CMP_PTN_new` a record that does not exist yet. */
export const tabName = (code: string, id: string | number = '') => (id === '' ? code : `${code}_${id}`);

/** Read from the end, because a code may contain underscores. So a code must not itself end in `_new` or `_` and a number. */
export function parseTab(tab: string): { code: string; id: string } | null {
  const match = /^([A-Z][A-Z0-9_]*?)(?:_(new|[1-9]\d{0,17}))?$/.exec(tab);
  return match?.[1] ? { code: match[1], id: match[2] ?? '' } : null;
}

// {url}: what stands in the address for {tab}. The database gives each program one, and it can change (ADR 0032).

/** A program as an address needs it. */
export type Addressed = Coded & { url?: string | null };
/** `code` never changes, so everything inside uses it. A system administrator can give the program another one to show, its `alias` (ADR 0033). */
type Coded = { code: string; alias?: string | null };
/** What a reader sees as the code of a program, and what `src/shell/pages.ts` finds its page by. */
export const shownCode = ({ code, alias }: Coded) => alias ?? code;

/** `partners` is the list, `partners/5` and `partners/new` are records. */
const URL_PARTS = /^(.*?)(?:\/(new|[1-9]\d{0,17}))?$/;

/** As the backend takes them: words in small letters, digits and -, with / between them. The last is no number and not "new". */
export const isUrl = (url: string) => /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/.test(url) && !/(^|\/)(new|\d+)$/.test(url);

/** Whether it may be the address of a program, for a server that does not know the programs of this user. */
export const looksLikeUrl = (part: string) => isUrl(URL_PARTS.exec(part)?.[1] ?? '');

/** A program without a url, and a page that is no program, keep their code in the address. */
export function urlOfTab(tab: string, programs: Addressed[]): string {
  const target = parseTab(tab);
  const program = target && programs.find(({ code }) => code === target.code);
  if (!program) return tab;
  return program.url ? program.url + (target.id && `/${target.id}`) : tabName(shownCode(program), target.id);
}

/** What is no url of these programs stays as it is: it may be a {tab} already, as in a link from before there were urls. */
export function tabOfUrl(part: string, programs: Addressed[]): string {
  const [, url, id] = URL_PARTS.exec(part) ?? [];
  const program = url && programs.find((one) => one.url === url);
  if (program) return tabName(program.code, id);
  const target = parseTab(part);
  const renamed = target && programs.find(({ alias }) => alias === target.code);
  return renamed ? tabName(renamed.code, target.id) : part;
}

/** The address of the nth new record. */
export const newRecord = (code: string, nth = 1) => tabName(code, 'new') + withNth('', nth);

/** What makes two addresses the same tab: {tab}, and which copy of it. */
export const tabId = (tab: string, search: string) => tab + withNth('', parseNth(search));

/** A target that a tab leads to. Where that is the same {tab}, as for a search or the record beside a list, it means the same copy. */
export function fromTab(target: string, from: { path: string; search: string } | null): string {
  const [path, ...rest] = target.split('?');
  const search = rest.join('?');
  if (!from || path !== from.path || new URLSearchParams(search).has('i')) return target;
  const nth = parseNth(from.search);
  return nth > 1 ? path + withNth(search, nth) : target;
}

// The whole address.

/** `account` and `language` are null when the address has none. `search` is empty or starts with `?`. */
export type Address = { account: number | null; language: Language | null; tab: string; search: string };

const PATH = new RegExp(`^(?:/u/(\\d)(?=/|$))?(?:/(${LANGUAGES.join('|')})(?=/|$))?/*(.*)$`);

/** What stands before the `?`, and the search with it, or empty. */
function parts(address: string) {
  const [path = '', ...search] = address.split('?');
  const query = search.join('?');
  return { path, search: query && `?${query}` };
}

/** Reads the path and search of an address on this site. `tab` is not checked: it may name no screen. */
export function parseAddress(address: string): Address {
  const { path, search } = parts(address);
  const [, account, language, tab] = PATH.exec(path) ?? [];
  return { account: account ? Number(account) : null, language: parseLanguage(language), tab: tab ?? '', search };
}

/** The proxy passes the address in this header, because a layout and the message loader are not told it. */
export const ADDRESS_HEADER = 'x-app-address';

/** Everything of one account sits below this path; its access cookie is bound to it. */
export const accountPath = (account: number) => `/u/${account}`;

/** What is left out is filled in by the proxy, which sends the browser on to the complete address. */
export function formatAddress({ account = null, language = null, tab = '', search = '' }: Partial<Address>): string {
  const path = (account === null ? '' : accountPath(account)) + (language ? `/${language}` : '') + (tab && `/${tab}`);
  return (path || '/') + search;
}

// The pages of system administrators: /system/{language}/{page}?{search}. They have no account in the address (ADR 0024).

/** Whether an address belongs to them. */
export const isSystem = (address: string) => /^\/system(?![^/?])/.test(address);

/** `page` is the path below the language, such as `packages/5`. */
type SystemAddress = { language: Language | null; page: string; search: string };

const SYSTEM_PATH = new RegExp(`^/system(?:/(${LANGUAGES.join('|')})(?=/|$))?/*(.*)$`);
/** Reached before signing in, so without a language in the address, as /login. */
const SYSTEM_WITHOUT_LANGUAGE = ['login', 'password'];

export function parseSystem(address: string): SystemAddress {
  const { path, search } = parts(address);
  const [, language, page] = SYSTEM_PATH.exec(path) ?? [];
  return { language: parseLanguage(language), page: page ?? '', search };
}

export const formatSystem = ({ language = null, page = '', search = '' }: Partial<SystemAddress>) =>
  `/system${language ? `/${language}` : ''}${page && `/${page}`}${search}`;

/** Whether the proxy must send the browser on to the address with a language. */
export const lacksLanguage = ({ language, page }: SystemAddress) => language === null && !SYSTEM_WITHOUT_LANGUAGE.includes(page);

// Both kinds.

export const languageOf = (address: string) => (isSystem(address) ? parseSystem(address) : parseAddress(address)).language;

/** The same page in another language. A sign-in page has no language, but the address it leads to may. */
export function inLanguage(address: string, language: Language): string {
  if (languageOf(address)) {
    return isSystem(address) ? formatSystem({ ...parseSystem(address), language }) : formatAddress({ ...parseAddress(address), language });
  }
  const [path, ...search] = address.split('?');
  const params = new URLSearchParams(search.join('?'));
  const target = params.get('redirect');
  if (!target || !languageOf(target)) return address;
  params.set('redirect', inLanguage(target, language));
  return `${path}?${params}`;
}

// What {search} can say, by the names of its parts.

export {
  copyOf, formatFilters, formatListSearch, isSetup, type ListSearch, type Paging, parseCopied, parseFilters, parseListSearch, parseNth, parseOpen, startSearch, withNth, withOpen,
  withSetup,
} from './search';
