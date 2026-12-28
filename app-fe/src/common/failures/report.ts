import { type Action, lastActions } from './actions';
import { cleanDigest, cleanMessage, cleanName, cleanPath, cleanScreen, cleanStack } from './clean';
import { lastTrace } from './trace';

export const PLACES = ['tab', 'frame', 'root', 'event', 'promise'] as const;
export type Place = (typeof PLACES)[number];

/** What a browser sends when our own code failed. Never what was typed, a body, the search of an address, a password, a token or a cookie. */
export type Report = {
  place: Place; name: string; message: string; stack: string[];
  /** Finds the line of the server, when the error came from there. */
  digest?: string;
  screen?: string; address: string; version: string;
  /** Who the backend said is signed in. */
  tenant?: string; user?: string;
  /** Of the last call that was refused. */
  traceId?: string;
  actions: (Action & { ago: number })[];
  /** Another number for each browser, only to count its reports: several stand behind one network address. */
  browser: string;
};

const REPORT_PATH = '/api/web-errors';
export const MOST_A_MINUTE = 10;
export const MINUTE = 60_000;

let signedIn: { tenant?: string; user: string } | null = null;
/** Only for a name that the backend has confirmed, never for one that was typed to sign in. */
export const reportAs = (who: typeof signedIn) => { signedIn = who; };

export const sameError = ({ name, message, stack }: Pick<Report, 'name' | 'message' | 'stack'>) => [name, message, stack[0]].join(' ');

/** What the error says and where, as far as that holds no value. */
export function describe(error: unknown): Pick<Report, 'name' | 'message' | 'stack' | 'digest'> {
  if (!(error instanceof Error)) return { name: 'Error', message: cleanMessage(typeof error === 'string' ? error : ''), stack: [] };
  const { message, stack = '', name } = error;
  // Those of an ApiFailure, known by their shape: its class belongs to the client of the backend, which nothing here may need.
  const { digest, error: refusal } = error as { digest?: unknown; error?: { status?: number; code?: string } };
  // The stack begins with the message, which may itself look like a stack.
  const at = message ? stack.indexOf(message) : -1;
  return {
    name: cleanName(name), message: cleanMessage(refusal?.status ? `refused ${refusal.status} ${refusal.code}` : message),
    stack: cleanStack((at < 0 ? stack : stack.slice(at + message.length)).split('\n')), digest: cleanDigest(digest),
  };
}

const KEPT = 'cargo-pilot.reports';
type Kept = { browser: string; sent: { at: number; error: string }[] };

/** Counted for the whole browser and over a reload: a page that crashes while it loads would report for ever. */
function mayReport(error: string): string | null {
  let kept: Kept = { browser: crypto.getRandomValues(new Uint32Array(4)).join('-'), sent: [] };
  try {
    const read = JSON.parse(localStorage.getItem(KEPT) ?? 'null') as Kept | null;
    if (read && typeof read.browser === 'string' && Array.isArray(read.sent)) kept = read;
  } catch { /* unreadable: start anew */ }
  const now = Date.now();
  const sent = kept.sent.filter(({ at }) => at <= now && now - at < MINUTE);
  if (sent.length >= MOST_A_MINUTE || sent.some((one) => one.error === error)) return null;
  localStorage.setItem(KEPT, JSON.stringify({ browser: kept.browser, sent: [...sent, { at: now, error }] }));
  return kept.browser;
}

/** Tells our server that our own code failed. `tab` is the screen it happened in, when that is known. It never fails itself. */
export function reportError(error: unknown, place: Place, tab?: string) {
  try {
    const found = describe(error);
    const browser = mayReport(sameError(found));
    if (!browser) return;
    const report: Report = {
      place, ...found, ...(tab !== undefined && { screen: cleanScreen(tab) }), address: cleanPath(location.pathname), version: process.env.APP_VERSION ?? '',
      ...signedIn, traceId: lastTrace(), actions: lastActions(), browser,
    };
    // Goes on when the page is left. No cookie is sent along.
    void fetch(REPORT_PATH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(report), credentials: 'omit', keepalive: true }).catch(() => {});
  } catch { /* a report must not be the next failure */ }
}
