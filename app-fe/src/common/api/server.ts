import 'server-only';
import { cookies } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { accessCookie } from '../auth/accessToken';
import { backendUrl } from './backend';
import type { Envelope, Fetcher, PageQuery } from './types';

/** A fetcher for server rendering, or null when this account has no live access token in its cookie. */
export async function serverFetcher(slot: number): Promise<Fetcher | null> {
  const token = (await cookies()).get(accessCookie(slot))?.value;
  if (!token) return null;
  const locale = await getLocale();
  return async <T,>(path: string, query: PageQuery = {}) => {
    const search = new URLSearchParams(Object.entries(query).flatMap(([key, value]) => (value === undefined ? [] : [[key, String(value)]])));
    const answer = await fetch(`${backendUrl()}/api${path}?${search}`, {
      headers: { authorization: `Bearer ${token}`, 'accept-language': locale },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!answer.ok) throw new Error(`${path} answered ${answer.status}`);
    return (await answer.json()) as Envelope<T>;
  };
}
