import { cleanLogin, cleanPath, cleanTrace } from './clean';
import { describe } from './report';

type Level = 'INFO' | 'WARN' | 'ERROR';
/** The names that the backend's lines have (ADR 0017), and more for one kind of line. A field without a value is left out. */
type Fields = { traceId?: string; tenant?: string; user?: string; [name: string]: unknown };

/** One line, whatever stands in a value: no line break, no other control character, and nothing that turns the direction of the text. */
const flat = (_: string, value: unknown) => (typeof value === 'string' ? value.replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, ' ') : value);

/** One JSON object per line, in the form that the backend writes for a log collector (ECS). */
export function log(level: Level, logger: string, message: string, fields: Fields = {}) {
  process.stdout.write(`${JSON.stringify({
    '@timestamp': new Date().toISOString(), log: { level, logger }, process: { pid: process.pid }, service: { name: 'web', version: process.env.APP_VERSION }, message, ...fields, ecs: { version: '8.11' },
  }, flat)}\n`);
}

/** The fields of an error, without the values that its message may hold. */
export function errorFields(error: unknown) {
  const { name, message, stack, digest } = describe(error);
  return { error: { type: name, message, stack_trace: stack.join(' < ') }, digest };
}

/** The company and the login that a token names. Nobody has checked it here, so this is only for a call that the backend has let in. */
function holderOf(authorization: string | null): Pick<Fields, 'tenant' | 'user'> {
  try {
    const claims = JSON.parse(Buffer.from(authorization!.split('.')[1]!, 'base64url').toString()) as { tenant?: unknown; sub?: unknown };
    return { tenant: cleanLogin(claims.tenant), user: cleanLogin(claims.sub) };
  } catch {
    return {};
  }
}

const SLOW = 1000;
/** Answers that may come before the token was checked: from the gateway, from us, or because it was wrong. */
const UNCHECKED = [401, 429, 502, 503, 504];

/** A forwarded call that was refused or slow. The backend has a line for each call, with the same trace id. */
export function logCall({ method, headers }: Request, path: string, status: number, durationMs: number, trace: string | null) {
  if (status < 400 && durationMs < SLOW) return;
  const cleaned = cleanPath(path);
  log(status >= 500 ? 'ERROR' : 'INFO', 'forward', `${method} ${cleaned} ${status} ${durationMs}ms`, {
    traceId: cleanTrace(trace), ...(!UNCHECKED.includes(status) && holderOf(headers.get('authorization'))), method, path: cleaned, status, durationMs,
  });
}
