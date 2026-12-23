import { type NextRequest, NextResponse } from 'next/server';

/**
 * Runs before every page. An address without an account goes to the first one, and the shell layout is told
 * the path (layouts do not receive it) so it can load the screen's data on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!/^\/u\/\d(\/|$)/.test(pathname)) {
    return NextResponse.redirect(new URL(`/u/0${pathname === '/' ? '' : pathname}${search}`, request.url));
  }
  const headers = new Headers(request.headers);
  headers.set('x-app-path', pathname.replace(/^\/u\/\d/, '') || '/');
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ['/((?!_next/|api/|login|favicon.ico).*)'] };
