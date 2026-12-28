import 'server-only';
import { log } from './log';
import { parseReport } from './parseReport';
import { readBody } from './readBody';
import { MINUTE, MOST_A_MINUTE, type Report, sameError } from './report';

/** Of all browsers together, for each process of this server. Whoever calls themselves another browser each time is stopped here. */
const MOST_OF_ALL = 200;
/** Bodies that are read at the same time. */
const MOST_READING = 20;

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

/** Counts this one, unless this browser has sent too many, or the same one a moment ago. */
function take(now: number, report: Report) {
  const { browser } = report;
  const error = sameError(report);
  const mine = taken.filter((one) => one.browser === browser);
  if (isFull(now) || mine.length >= MOST_A_MINUTE || mine.some((one) => one.error === error)) return false;
  taken.push({ at: now, browser, error });
  return true;
}

function write({ place, name, message, stack, digest, screen, address, version, tenant, user, traceId, actions }: Report) {
  // `claimed`: the company, the user and the trace id are what the browser says, unlike on the other lines.
  log('WARN', 'browser', `${name}: ${message} in ${screen ?? address}`, {
    screen, address, version, tenant, user, traceId, claimed: true, place, digest, error: { type: name, message, stack_trace: stack.join(' < ') },
    actions: actions.map(({ kind, of, status, ago }) => `${ago}s ago ${kind} ${of}${status === undefined ? '' : ` ${status || 'no answer'}`}`),
  });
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
  const text = await readBody(request).finally(() => { reading--; });
  if (text === null) return answer(413);
  const report = parseReport(text);
  if (!report) return answer(400);
  if (!take(Date.now(), report)) return answer(429);
  write(report);
  return answer(204);
}
