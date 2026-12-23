import { problem } from '@/common/api/forward';
import { forwardSystem } from '@/system/session/server';

/** Only the calls of system administrators pass here (ADR 0024). */
const system = async (request: Request) =>
  (new URL(request.url).pathname.startsWith('/api/system/') ? forwardSystem(request) : problem(404, 'notFound', 'not on this address'));

export { system as DELETE, system as GET, system as POST, system as PUT };
