import { readAccessToken, refresh } from '../auth/accounts';
import type { ApiError, Envelope } from './types';

export class ApiFailure extends Error {
  constructor(readonly error: ApiError) {
    super(error.detail);
  }
}

export const slotOfPage = () => Number(/^\/u\/(\d)/.exec(location.pathname)?.[1] ?? 0);

/** Every browser call to the backend goes through here: it attaches, renews and gives up on the token. */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<Envelope<T>> {
  const slot = slotOfPage();
  const send = (token: string) =>
    fetch(`/api${path}`, {
      method: init.method ?? 'GET',
      headers: { authorization: `Bearer ${token}`, 'accept-language': document.documentElement.lang, ...(init.body ? { 'content-type': 'application/json' } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });

  let token = readAccessToken(slot) ?? (await refresh(slot, null));
  let answer = token ? await send(token) : null;
  if (answer?.status === 401) {
    token = await refresh(slot, token);
    answer = token ? await send(token) : null;
  }
  if (!answer || answer.status === 401) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the data of the signed-out account
    location.assign(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
    return new Promise(() => {});
  }
  if (answer.status === 204) return { data: undefined as T, meta: null };
  const body: unknown = await answer.json().catch(() => null);
  if (!answer.ok) throw new ApiFailure((body as ApiError | null) ?? { status: answer.status, code: 'unknown', detail: '', fields: [] });
  return body as Envelope<T>;
}
