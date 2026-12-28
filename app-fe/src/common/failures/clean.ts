import { LANGUAGES } from '../navigation/address';

/**
 * What a report and a line of the log may hold (02-design/frontend-errors.md). A text that somebody typed, or that stands on a record, cannot be
 * told from one of ours. So nothing is searched for such texts: only what is known to be ours passes, and the rest becomes `*`.
 * The browser cleans before it sends, and the server once more, because its address is open to anybody. Cleaning twice changes nothing.
 */
export const LEFT_OUT = '(left out)';

/** The sentences of browsers, React, axios and ourselves, and of each only the part that never holds a value. */
const SENTENCES = [
  /^Cannot (?:read|set) properties of (?:undefined|null)/, /^can't access property/, /^(?:undefined|null) is not an object/,
  /^Assignment to constant variable/,
  /^Maximum call stack size exceeded/, /^too much recursion/, /^Invalid (?:array length|time value)/, /^Converting circular structure to JSON/, /^Object\.fromEntries requires/,
  /^Minified React error #\d{1,4}/, /^Hydration failed/, /^An error occurred in the Server Components render/,
  /^Failed to execute '[A-Za-z]{1,40}' on '[A-Za-z]{1,40}'/, /^Failed to (?:load chunk|fetch)/, /^Loading (?:CSS )?chunk/, /^Load failed/, /^fetch failed/,
  /^Network Error$/, /^Request (?:aborted|failed with status code \d{3}$)/, /^timeout of \d{1,7}ms exceeded/,
  /^refused \d{3} [A-Za-z]{1,40}$/,
];

/** These begin with a value or a name: `"x" is not valid JSON`, or `x is not a function` for a text that was passed on as one. */
const ABOUT_A_VALUE = / (is not (?:a function|iterable|defined|a constructor|valid JSON|an object|an entry object)|before initialization)\b/;

/** Which of these an error says. The place in the stack tells the rest to whoever has the source. */
export function cleanMessage(message: string): string {
  const [line = ''] = message.slice(0, 500).split(/[\r\n]/);
  for (const sentence of SENTENCES) {
    const found = sentence.exec(line)?.[0];
    if (found) return found;
  }
  const about = ABOUT_A_VALUE.exec(line)?.[1];
  return about ? `* ${about}` : LEFT_OUT;
}

export const cleanName = (name: string) => (/^(?:[A-Z][A-Za-z]{0,30})?(?:Error|Failure|Exception)$/.test(name) ? name : 'Error');

const FRAMES = 20;
/** A file of the build with line and column. The names of functions are left out: some are made of values, and the build shortens the others anyway. */
const FRAME = /((?:_next\/static|\.next\/(?:server|dev|standalone)|node_modules|node:)[\w./@%~()[\]-]{0,200}:\d{1,7}:\d{1,7})\)?$/;

export const cleanStack = (lines: string[]) => lines.flatMap((line) => FRAME.exec(line.trim().slice(-300).replaceAll('\\', '/'))?.[1] ?? []).slice(0, FRAMES);

/** The parts of our addresses and of the calls. A new one is added here; until then a report shows `*` for it. */
const WORDS = new Set([...LANGUAGES, ...`
  u system login password api auth refresh logout logout-everywhere password-link sessions context languages web-errors
  partners locations offices users user-limit roles controls options backups restore file differences settings own-columns shortcuts animations
  menu programs buttons rules versions try choice-lists choices changes activities history
  customers tenants connection connection-test first-administrator subscriptions activate suspend packages starting-roles administrators log new
`.trim().split(/\s+/)]);
const CODE = /^[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(?:_0\d\d)?$/;

/** A path without its search. The code of a tenant or a role is a text of a record, the number of a record is not. */
export const cleanPath = (path: string) => path.slice(0, 500).split(/[?#]/)[0]!.split('/').slice(0, 12)
  .map((part) => (part === '' || WORDS.has(part) || /^\d{1,18}$/.test(part) || CODE.test(part) ? part : '*')).join('/');

/** The tab as the application names it, such as MDM_CMP_PTN_5 or tenants/new, and `home` for the first page. */
export function cleanScreen(tab: string): string {
  if (tab === '') return 'home';
  const [, code = '', id = ''] = /^(.*?)(_(?:new|\d{1,18}))?$/.exec(tab) ?? [];
  return CODE.test(code) || code === 'PROFILE' ? code + id : tab === 'home' ? tab : cleanPath(tab);
}

/** The names that we give to buttons and shortcuts. */
export const cleanButton = (name: string) => (/^(?:action-[A-Za-z0-9_-]{1,50}|[a-z]{1,20}\.[a-zA-Z]{1,20})$/.test(name) ? name : '*');

/** A number that Next gives to an error of the server. */
export const cleanDigest = (digest: unknown) => (/^[\w@]{1,40}$/.test(String(digest ?? '')) ? String(digest) : undefined);

export const cleanTrace = (id: unknown) => (typeof id === 'string' && /^[0-9a-f]{16,32}$/.test(id) ? id : undefined);

/** Who the backend said is signed in. */
export const cleanLogin = (name: unknown) => (typeof name === 'string' && /^[\w.@-]{1,60}$/.test(name) ? name : undefined);
