import 'server-only';
import { KINDS, MOST_ACTIONS } from './actions';
import { cleanButton, cleanDigest, cleanLogin, cleanMessage, cleanName, cleanPath, cleanScreen, cleanStack, cleanTrace } from './clean';
import { log } from './log';
import { MINUTE, MOST_A_MINUTE, PLACES, type Report, sameError } from './report';

const MOST_BYTES = 16 * 1024;
/** Of all browsers together, for each process of this server. Whoever calls themselves another browser each time is stopped here. */
const MOST_OF_ALL = 200;
/** Bodies that are read at the same time, and how long one may take: a slow one would hold its place for ever. */
const MOST_READING = 20;
const PATIENCE = 5000;

let reading = 0;
let taken: { at: number; browser: string; error: string }[] = [];
let toldAt = 0;

const answer = (status: number) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

/** A page of another site cannot send JSON here without asking first, which is never answered. This also stops one that finds a way. */
function isOurs({ headers }: Request) {
  const site = headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  // Browsers without that header still name the page.
  const origin = headers.get('origin');
  const host = headers.get('x-forwarded-host') ?? headers.get('host');
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
}

/** The body, or null when it is too long, whatever its headers say, or takes too long. */
async function read({ body, headers }: Request): Promise<string | null> {
  if (!body || Number(headers.get('content-length') ?? 0) > MOST_BYTES) return null;
  const reader = body.getReader();
  // Whoever waits for more gets an end then, as if all had come.
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    void reader.cancel().catch(() => {});
  }, PATIENCE);
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return late ? null : Buffer.concat(parts).toString();
      size += value.byteLength;
      if (size > MOST_BYTES) {
        void reader.cancel().catch(() => {});
        return null;
      }
      parts.push(value);
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const isText = (value: unknown, most: number): value is string => typeof value === 'string' && value.length <= most;
const isOptional = (value: unknown, most: number) => value === undefined || isText(value, most);
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** Only what a report has, cleaned once more, or null. Anything else in it is dropped without a word. */
function parse(text: string): Report | null {
  let sent: Partial<Record<keyof Report, unknown>> | null;
  try {
    sent = JSON.parse(text) as typeof sent;
  } catch {
    return null;
  }
  if (typeof sent !== 'object' || sent === null) return null;
  const { place, name, message, stack, digest, screen, address, version, tenant, user, traceId, actions, browser } = sent;
  const known = PLACES.find((one) => one === place);
  if (!known || !isText(name, 100) || !isText(message, 500) || !isText(address, 500) || !isText(version, 40) || !isText(browser, 60) || !browser) return null;
  if (![digest, screen, tenant, user, traceId].every((value) => isOptional(value, 100))) return null;
  if (!Array.isArray(stack) || stack.length > 20 || !stack.every((line) => isText(line, 300))) return null;
  if (!Array.isArray(actions) || actions.length > MOST_ACTIONS) return null;
  const did: Report['actions'] = [];
  for (const one of actions as unknown[]) {
    if (typeof one !== 'object' || one === null) return null;
    const { kind, of, status, ago } = one as Partial<Record<keyof Report['actions'][number], unknown>>;
    const what = KINDS.find((other) => other === kind);
    if (!what || !isText(of, 300) || !isCount(ago) || !(status === undefined || (isCount(status) && status < 600))) return null;
    if (what !== 'call') did.push({ kind: what, of: (what === 'press' ? cleanButton : cleanScreen)(of), ago });
    else {
      const [, method, path] = /^(GET|POST|PUT|DELETE) (.*)$/.exec(of) ?? [];
      if (!method) return null;
      did.push({ kind: what, of: `${method} ${cleanPath(path!)}`, status, ago });
    }
  }
  return {
    place: known, name: cleanName(name), message: cleanMessage(message), stack: cleanStack(stack), digest: cleanDigest(digest),
    screen: typeof screen === 'string' ? cleanScreen(screen) : undefined, address: cleanPath(address), version: /^[\w.+-]*$/.test(version) ? version : '*',
    tenant: cleanLogin(tenant), user: cleanLogin(user), traceId: cleanTrace(traceId), actions: did, browser,
  };
}

/** Reports are lost. It says so once a minute. */
function tellLost(now: number, why: string) {
  if (now - toldAt < MINUTE) return;
  toldAt = now;
  log('WARN', 'browser', `${why}, the rest is dropped`);
}

/** Whether there is no room for one more in this minute. */
function isFull(now: number) {
  taken = taken.filter(({ at }) => now - at < MINUTE);
  if (taken.length < MOST_OF_ALL) return false;
  tellLost(now, `more than ${MOST_OF_ALL} reports in a minute`);
  return true;
}

/** An error of a browser becomes one line of the log. Anybody can call this, signed in or not, so nothing in it is believed. */
export async function receive(request: Request): Promise<Response> {
  if (!isOurs(request)) return answer(403);
  if (request.headers.get('content-type')?.split(';')[0]!.trim().toLowerCase() !== 'application/json') return answer(415);
  if (isFull(Date.now())) return answer(429);
  if (reading >= MOST_READING) {
    tellLost(Date.now(), `${MOST_READING} reports are read at the same time`);
    return answer(429);
  }
  reading++;
  const text = await read(request).finally(() => { reading--; });
  if (text === null) return answer(413);
  const report = parse(text);
  if (!report) return answer(400);

  const now = Date.now();
  const { browser, actions, place, name, message, stack, digest, ...where } = report;
  const error = sameError(report);
  const mine = taken.filter((one) => one.browser === browser);
  if (isFull(now) || mine.length >= MOST_A_MINUTE || mine.some((one) => one.error === error)) return answer(429);
  taken.push({ at: now, browser, error });

  // `claimed`: the company, the user and the trace id are what the browser says, unlike on the other lines.
  log('WARN', 'browser', `${name}: ${message} in ${where.screen ?? where.address}`, {
    ...where, claimed: true, place, digest, error: { type: name, message, stack_trace: stack.join(' < ') },
    actions: actions.map(({ kind, of, status, ago }) => `${ago}s ago ${kind} ${of}${status === undefined ? '' : ` ${status || 'no answer'}`}`),
  });
  return answer(204);
}
