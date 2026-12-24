import { type NextRequest, NextResponse } from 'next/server';
import { ADDRESS_HEADER, formatAddress, isSystem, LANGUAGE_COOKIE, parseAddress, parseLanguage } from '@/common/navigation/address';

/**
 * Runs before every page. An address without an account or a language is sent on to the complete one, and the
 * address is passed to the server components, which do not receive it.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Pages for system administrators have no account and no language in the address (ADR 0024).
  if (isSystem(pathname)) return passOn(request);
  const address = parseAddress(pathname + search);
  if (address.account === null || address.language === null) {
    const language = address.language ?? parseLanguage(request.cookies.get(LANGUAGE_COOKIE)?.value) ?? 'en';
    return NextResponse.redirect(new URL(formatAddress({ ...address, account: address.account ?? 0, language }), request.url));
  }
  return passOn(request);
}

function passOn(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(ADDRESS_HEADER, request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ['/((?!_next/|api/|login|password|favicon.ico|icon.svg).*)'] };
