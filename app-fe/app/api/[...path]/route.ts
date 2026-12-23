import { forward, problem } from '@/common/api/forward';

/** The calls of system administrators belong to the other application (ADR 0024). */
const tenants = async (request: Request) =>
  (/^\/api\/system(\/|$)/i.test(decodeURIComponent(new URL(request.url).pathname)) ? problem(404, 'notFound', 'not on this address') : forward(request));

export { tenants as DELETE, tenants as GET, tenants as POST, tenants as PUT };
