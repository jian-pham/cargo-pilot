import 'server-only';
import { logCall } from '../failures/log';
import { backendUrl } from './backend';

export const problem = (status: number, code: string, detail: string, headers?: HeadersInit) => Response.json({ status, code, message: '', detail, fields: [] }, { status, headers });

/**
 * Forwards /api to the backend. A handler instead of a rewrite because rewrites are fixed at build time,
 * and one image must run against any backend. `body` replaces the one that was sent.
 */
export async function forward(request: Request, body?: string): Promise<Response> {
  const { pathname, search } = new URL(request.url);
  const headers = new Headers();
  for (const name of ['authorization', 'content-type', 'accept-language', 'x-screen', 'accepted-warnings', 'seen-choices', 'idempotency-key']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const sent = body ?? (request.method === 'GET' ? undefined : await request.arrayBuffer());
  const start = performance.now();
  const done = (status: number, traceId: string | null) => logCall(request, pathname, status, Math.round(performance.now() - start), traceId);
  try {
    const answer = await fetch(backendUrl() + pathname + search, { method: request.method, headers, body: sent, cache: 'no-store', redirect: 'manual' });
    const kept = new Headers();
    for (const name of ['content-type', 'x-trace-id']) {
      const value = answer.headers.get(name);
      if (value) kept.set(name, value);
    }
    done(answer.status, kept.get('x-trace-id'));
    return new Response(answer.body, { status: answer.status, headers: kept });
  } catch {
    // The backend made no trace id, so the user gets one of ours to name the line in the log.
    const traceId = crypto.randomUUID().replaceAll('-', '');
    done(502, traceId);
    return problem(502, 'unknown', 'backend unreachable', { 'x-trace-id': traceId });
  }
}
