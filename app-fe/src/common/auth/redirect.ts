import { formatAddress, parseAddress } from '../navigation/address';

/**
 * Where to go after signing in: language, tab and search, without the account, which is chosen there. Only an
 * address on this site, so a crafted link cannot send a user elsewhere.
 */
export function safeRedirect(target: string | undefined): string {
  if (!target?.startsWith('/') || !URL.canParse(target, 'http://internal')) return '/';
  const url = new URL(target, 'http://internal');
  return url.origin === 'http://internal' ? formatAddress({ ...parseAddress(url.pathname + url.search), account: null }) : '/';
}
