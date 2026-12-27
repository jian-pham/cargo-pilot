import 'server-only';
import { backendUrl } from './backend';

export const problem = (status: number, code: string, detail: string) => Response.json({ status, code, message: '', detail, fields: [] }, { status });

/**
 * Forwards /api to the backend. A handler instead of a rewrite because rewrites are fixed at build time,
 * and one image must run against any backend. `body` replaces the one that was sent.
 */
export async function forward(request: Request, body?: string): Promise<Response> {
  const { pathname, search } = new URL(request.url);
  const headers = new Headers();
  for (const name of ['authorization', 'content-type', 'accept-language', 'x-screen', 'accepted-warnings']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const sent = body ?? (request.method === 'GET' ? undefined : await request.arrayBuffer());
  try {
    const answer = await fetch(backendUrl() + pathname + search, { method: request.method, headers, body: sent, cache: 'no-store', redirect: 'manual' });
    const kept = new Headers();
    for (const name of ['content-type', 'x-trace-id']) {
      const value = answer.headers.get(name);
      if (value) kept.set(name, value);
    }
    return new Response(answer.body, { status: answer.status, headers: kept });
  } catch {
    return problem(502, 'unknown', 'backend unreachable');
  }
}
