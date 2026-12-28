/**
 * The whole form of an address, for the proxy, the server and the browser:
 *
 *   /u/{account}/{language}/{url}?{search}      /u/0/vi/partners?q=blue&page=2
 *
 * Nothing else may know it. Inside the app a target is only `{tab}?{search}`, with the code of the program: `MDM_CMP_PTN?q=blue`. The home
 * screen is the empty string.
 */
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
export type Coded = { code: string; alias?: string | null };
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

/** The address of a new record that starts as a copy of another one (ADR 0025). */
export const copyOf = (target: string, from: number) => `${target}${target.includes('?') ? '&' : '?'}from=${from}`;

/** The number of the record that a new one is a copy of, or null. */
export function parseCopied(search: string): string | null {
  const from = new URLSearchParams(search).get('from') ?? '';
  return /^[1-9]\d{0,17}$/.test(from) ? from : null;
}

// The same {tab} can be open more than once: `MDM_CMP_PTN?i=2` is its second copy, `MDM_CMP_PTN_new?i=2` a second new record. Nothing
// else in the search tells tabs apart.

/** The search with the number of the copy, which the first one does not need. */
export function withNth(search: string, nth: number): string {
  const params = new URLSearchParams(search);
  params.delete('i');
  const rest = params.toString();
  return nth > 1 ? `?i=${nth}${rest && `&${rest}`}` : rest && `?${rest}`;
}

/** Which copy an address means: 1 unless `i` says otherwise. */
export function parseNth(search: string): number {
  const i = new URLSearchParams(search).get('i') ?? '';
  return /^[1-9]\d?$/.test(i) ? Number(i) : 1;
}

/** The search of a tab as it is first opened: no filter, page or open record. It stays the same copy, and a new record that copies another one still does. */
export function startSearch(search: string): string {
  const from = parseCopied(search);
  return withNth(from ? `?from=${from}` : '', parseNth(search));
}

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

/** Reads the path and search of an address on this site. `tab` is not checked: it may name no screen. */
export function parseAddress(address: string): Address {
  const [path = '', ...search] = address.split('?');
  const [, account, language, tab] = PATH.exec(path) ?? [];
  const query = search.join('?');
  return { account: account ? Number(account) : null, language: parseLanguage(language), tab: tab ?? '', search: query && `?${query}` };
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
export type SystemAddress = { language: Language | null; page: string; search: string };

const SYSTEM_PATH = new RegExp(`^/system(?:/(${LANGUAGES.join('|')})(?=/|$))?/*(.*)$`);
/** Reached before signing in, so without a language in the address, as /login. */
const SYSTEM_WITHOUT_LANGUAGE = ['login', 'password'];

export function parseSystem(address: string): SystemAddress {
  const [path = '', ...search] = address.split('?');
  const [, language, page] = SYSTEM_PATH.exec(path) ?? [];
  const query = search.join('?');
  return { language: parseLanguage(language), page: page ?? '', search: query && `?${query}` };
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

// {search} also names the record that is open beside its list (ADR 0026): `open=5`, or `open=new`.

/** `form` is another one for records that are known by a code instead of a number. */
export function parseOpen(search: string, form = /^(?:new|[1-9]\d{0,17})$/): string {
  const open = new URLSearchParams(search).get('open') ?? '';
  return form.test(open) ? open : '';
}

/** The same list with this record beside it, or with none when `id` is empty. */
export function withOpen(search: string, id: string | number): string {
  const params = new URLSearchParams(search);
  if (id === '') params.delete('open');
  else params.set('open', String(id));
  return params.size ? `?${params}` : '';
}

// {search} also says that the company sets up the screen instead of using it (02-design/screen-setup.md): `setup=1`.

export const isSetup = (search: string) => new URLSearchParams(search).get('setup') === '1';

/** The same search in that mode, or out of it, so that the list is found again as it was left. */
export function withSetup(search: string, on: boolean): string {
  const params = new URLSearchParams(search);
  if (on) params.set('setup', '1');
  else params.delete('setup');
  return params.size ? `?${params}` : '';
}

// {search} of a list. Pages count from 1 in the address and from 0 in the API.

/** `size` is how many rows the user asked for. Without it the backend decides, by the options of the company. */
export type Paging = { page: number; size?: number };
export type ListSearch = Paging & { q: string };

/** The most rows that the backend's PageQuery gives on one page. */
const MOST_ROWS = 200;

function parsePaging(params: URLSearchParams): Paging {
  const page = params.get('page') ?? '';
  const size = params.get('size') ?? '';
  return { page: /^[1-9]\d{0,8}$/.test(page) ? Number(page) - 1 : 0, ...(/^[1-9]\d{0,2}$/.test(size) && Number(size) <= MOST_ROWS && { size: Number(size) }) };
}

function addPaging(params: URLSearchParams, { page, size }: Paging) {
  if (size) params.set('size', String(size));
  if (page > 0) params.set('page', String(page + 1));
}

/** The limits are those of the backend's PageQuery. An invalid value is ignored. */
export function parseListSearch(search: string): ListSearch {
  const params = new URLSearchParams(search);
  const q = params.get('q')?.trim() ?? '';
  return { q: q.length > 100 || q.includes('\0') ? '' : q, ...parsePaging(params) };
}

/** Empty for the first page of everything. */
export function formatListSearch({ q, ...paging }: ListSearch): string {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  addPaging(params, paging);
  return params.size ? `?${params}` : '';
}

/** The filters of a list that has more than a search box. Each name is also the one in the address, and '' means no filter. */
export function parseFilters<K extends string>(search: string, names: readonly K[]): Paging & Record<K, string> {
  const params = new URLSearchParams(search);
  const read = (name: string) => (params.get(name) ?? '').replaceAll('\0', '').trim().slice(0, 100);
  return { ...(Object.fromEntries(names.map((name) => [name, read(name)])) as Record<K, string>), ...parsePaging(params) };
}

/** Empty for the first page of everything. */
export function formatFilters({ page, size, ...filters }: Paging & Record<string, string | number | undefined>): string {
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== '').map(([name, value]) => [name, String(value)]));
  addPaging(params, { page, size });
  return params.size ? `?${params}` : '';
}
