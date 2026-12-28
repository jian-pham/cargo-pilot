import { accountPath } from '../navigation/address';

/**
 * The short-lived access token of an account, in a cookie that scripts can read, scoped to the account's path: so the Next server can
 * render the first page with data and the browser can put it in the Authorization header. The backend never reads the cookie.
 */
export const accessCookie = (slot: number) => `cp_access_${slot}`;

/** A `maxAge` of 0 takes the token away. */
export function keepAccessToken(slot: number, token: string, maxAge: number) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${accessCookie(slot)}=${token}; Path=${accountPath(slot)}; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export const dropAccessToken = (slot: number) => keepAccessToken(slot, '', 0);

export function readAccessToken(slot: number): string | null {
  return document.cookie.split('; ').find((c) => c.startsWith(`${accessCookie(slot)}=`))?.split('=')[1] ?? null;
}
