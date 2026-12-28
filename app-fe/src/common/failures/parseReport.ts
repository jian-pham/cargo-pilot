import 'server-only';
import { KINDS, MOST_ACTIONS } from './actions';
import { cleanButton, cleanDigest, cleanLogin, cleanMessage, cleanName, cleanPath, cleanScreen, cleanStack, cleanTrace } from './clean';
import { PLACES, type Report } from './report';

type Did = Report['actions'][number];
type Unchecked<T> = Partial<Record<keyof T, unknown>>;

const isText = (value: unknown, most: number): value is string => typeof value === 'string' && value.length <= most;
const isOptional = (value: unknown, most: number) => value === undefined || isText(value, most);
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** One of the last actions of the user, or null when it is none. */
function parseAction(one: unknown): Did | null {
  if (typeof one !== 'object' || one === null) return null;
  const { kind, of, status, ago } = one as Unchecked<Did>;
  const what = KINDS.find((other) => other === kind);
  if (!what || !isText(of, 300) || !isCount(ago) || !(status === undefined || (isCount(status) && status < 600))) return null;
  if (what !== 'call') return { kind: what, of: (what === 'press' ? cleanButton : cleanScreen)(of), ago };
  const [, method, path] = /^(GET|POST|PUT|DELETE) (.*)$/.exec(of) ?? [];
  return method ? { kind: what, of: `${method} ${cleanPath(path!)}`, status, ago } : null;
}

/** All of them, or null when one is none. */
function parseActions(actions: unknown): Did[] | null {
  if (!Array.isArray(actions) || actions.length > MOST_ACTIONS) return null;
  const did: Did[] = [];
  for (const one of actions as unknown[]) {
    const action = parseAction(one);
    if (!action) return null;
    did.push(action);
  }
  return did;
}

function parseObject(text: string): Unchecked<Report> | null {
  try {
    const sent: unknown = JSON.parse(text);
    return typeof sent === 'object' && sent !== null ? sent : null;
  } catch {
    return null;
  }
}

/** Only what a report has, cleaned once more, or null. Anything else in it is dropped without a word. */
export function parseReport(text: string): Report | null {
  const sent = parseObject(text);
  if (!sent) return null;
  const { place, name, message, stack, digest, screen, address, version, tenant, user, traceId, browser } = sent;
  const known = PLACES.find((one) => one === place);
  if (!known || !isText(name, 100) || !isText(message, 500) || !isText(address, 500) || !isText(version, 40) || !isText(browser, 60) || !browser) return null;
  if (![digest, screen, tenant, user, traceId].every((value) => isOptional(value, 100))) return null;
  if (!Array.isArray(stack) || stack.length > 20 || !stack.every((line) => isText(line, 300))) return null;
  const actions = parseActions(sent.actions);
  if (!actions) return null;
  return {
    place: known, name: cleanName(name), message: cleanMessage(message), stack: cleanStack(stack), digest: cleanDigest(digest),
    screen: typeof screen === 'string' ? cleanScreen(screen) : undefined, address: cleanPath(address), version: /^[\w.+-]*$/.test(version) ? version : '*',
    tenant: cleanLogin(tenant), user: cleanLogin(user), traceId: cleanTrace(traceId), actions, browser,
  };
}
