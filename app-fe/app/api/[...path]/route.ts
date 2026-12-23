import { backendUrl } from '@/common/api/backend';

/**
 * Forwards /api to the backend. A handler instead of a rewrite because rewrites are fixed at build time,
 * and one image must run against any backend.
 */
async function forward(request: Request) {
  const { pathname, search } = new URL(request.url);
  const headers = new Headers();
  for (const name of ['authorization', 'content-type', 'accept-language']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const body = request.method === 'GET' ? undefined : await request.arrayBuffer();
  try {
    const answer = await fetch(backendUrl() + pathname + search, { method: request.method, headers, body, cache: 'no-store', redirect: 'manual' });
    const kept = new Headers();
    for (const name of ['content-type', 'x-trace-id']) {
      const value = answer.headers.get(name);
      if (value) kept.set(name, value);
    }
    return new Response(answer.body, { status: answer.status, headers: kept });
  } catch {
    return Response.json({ status: 502, code: 'unknown', detail: 'backend unreachable', fields: [] }, { status: 502 });
  }
}

export { forward as DELETE, forward as GET, forward as POST, forward as PUT };
