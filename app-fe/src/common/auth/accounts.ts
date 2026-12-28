import axios from 'axios';
import { failureOf } from '../api/failure';
import type { Envelope } from '../api/types';
import { dropAccessToken, keepAccessToken, readAccessToken } from './accessToken';
import { listAccounts, storeAccounts, updateAccount } from './storedAccounts';

export { readAccessToken } from './accessToken';
export { type Account, forgetAccount, listAccounts, subscribeAccounts } from './storedAccounts';

type TokenResponse = { accessToken: string; expiresIn: number; refreshToken: string; displayName: string };

export const MAX_ACCOUNTS = 10;

/** Every place is taken, so another account cannot be added. */
export class TooManyAccounts extends Error {}

/** Without the client's interceptors: these calls carry no access token, and each reads the status itself. */
const post = <T = unknown>(path: string, body: unknown) => axios.post<T>(path, body, { validateStatus: () => true });

/** Returns the slot, or null when the credentials are refused. The same account keeps its slot. */
export async function signIn(tenant: string, loginId: string, password: string): Promise<number | null> {
  const answer = await post<Envelope<TokenResponse>>('/api/auth/login', { tenant, loginId, password });
  if (answer.status === 401 || answer.status === 400) return null;
  if (answer.status !== 200) throw failureOf(answer);
  const { data } = answer.data;
  const others = listAccounts().filter((a) => a.tenant !== tenant || a.loginId !== loginId);
  const known = listAccounts().find((a) => a.tenant === tenant && a.loginId === loginId);
  let slot = known?.slot ?? 0;
  if (!known) while (others.some((a) => a.slot === slot)) slot++;
  if (slot >= MAX_ACCOUNTS) throw new TooManyAccounts();
  storeAccounts([...others, { slot, tenant, loginId, displayName: data.displayName, refreshToken: data.refreshToken }]);
  keepAccessToken(slot, data.accessToken, data.expiresIn);
  return slot;
}

/** Spends the refresh token, unless another browser tab has got a newer access token than the `rejected` one meanwhile. */
async function renew(slot: number, rejected: string | null): Promise<string | null> {
  const latest = readAccessToken(slot);
  if (latest && latest !== rejected) return latest;
  const account = listAccounts().find((a) => a.slot === slot);
  if (!account?.refreshToken) return null;
  const answer = await post<Envelope<TokenResponse>>('/api/auth/refresh', { tenant: account.tenant, refreshToken: account.refreshToken });
  if (answer.status === 401) {
    updateAccount(slot, { refreshToken: null });
    dropAccessToken(slot);
    return null;
  }
  if (answer.status !== 200) throw failureOf(answer);
  const { data } = answer.data;
  updateAccount(slot, { refreshToken: data.refreshToken });
  keepAccessToken(slot, data.accessToken, data.expiresIn);
  return data.accessToken;
}

const running = new Map<number, Promise<string | null>>();

/** One refresh at a time per account, across browser tabs too: spending a refresh token twice revokes it. */
export function refresh(slot: number, rejected: string | null): Promise<string | null> {
  const current = running.get(slot);
  if (current) return current;
  // Async, so that a browser without locks refuses the promise instead of throwing here.
  const locked = async () => navigator.locks.request(`cargo-pilot.refresh.${slot}`, () => renew(slot, rejected));
  const started = locked().finally(() => running.delete(slot));
  running.set(slot, started);
  return started;
}

/** As Google: only all accounts at once. They stay in the chooser, signed out. */
export async function signOutAll() {
  await Promise.allSettled(
    listAccounts().filter((a) => a.refreshToken).map((a) => post('/api/auth/logout', { tenant: a.tenant, refreshToken: a.refreshToken })),
  );
  for (const a of listAccounts()) dropAccessToken(a.slot);
  storeAccounts(listAccounts().map((a) => ({ ...a, refreshToken: null })));
}
