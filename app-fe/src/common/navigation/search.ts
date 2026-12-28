/** What the {search} of an address can say. Part of `address.ts`, which hands it on: everything else imports it from there. */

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
