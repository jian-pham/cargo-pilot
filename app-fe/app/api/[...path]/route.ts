import { forward, problem } from '@/common/api/forward';
import { forwardSystem, SYSTEM_API } from '@/system/session/server';

/** The calls of system administrators keep their refresh token on this server (ADR 0024); every other call only passes. */
const handle = async (request: Request) => {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith(SYSTEM_API)) return forwardSystem(request);
  // The same path in another spelling would pass without that care.
  if (decodeURIComponent(pathname).toLowerCase().startsWith(SYSTEM_API)) return problem(404, 'notFound', 'unknown path');
  return forward(request);
};

export { handle as DELETE, handle as GET, handle as POST, handle as PUT };
