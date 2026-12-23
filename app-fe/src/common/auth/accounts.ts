import axios from 'axios';
import type { Envelope } from '../api/types';
import { accountPath } from '../navigation/address';

/**
 * Accounts signed in on this browser, one per slot, chosen by the address (ADR 0003).
 *
 * localStorage holds the list and the refresh tokens. The short-lived access token sits in a cookie that
 * scripts can read, scoped to the account's path, so the Next server can render the first page with data and the
 * browser can put it in the Authorization header. The backend never reads the cookie.
 */
export type Account = { slot: number; tenant: string; loginId: string; displayName: string; refreshToken: string | null };
type TokenResponse = { accessToken: string; expiresIn: number; refreshToken: string; displayName: string };

const KEY = 'cargo-pilot.accounts';
export const MAX_ACCOUNTS = 10;
export const accessCookie = (slot: number) => `cp_access_${slot}`;

export function listAccounts(): Account[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Account[];
  } catch {
    return [];
  }
}

const listeners = new Set<() => void>();

function store(accounts: Account[]) {
  localStorage.setItem(KEY, JSON.stringify(accounts.sort((a, b) => a.slot - b.slot)));
  listeners.forEach((listener) => listener());
}

/** Tells about every change of the list, also one made in another tab of the browser. */
export function subscribeAccounts(listener: () => void) {
  const other = (event: StorageEvent) => { if (event.key === KEY || event.key === null) listener(); };
  listeners.add(listener);
  window.addEventListener('storage', other);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', other);
  };
}

function update(slot: number, change: Partial<Account>) {
  store(listAccounts().map((a) => (a.slot === slot ? { ...a, ...change } : a)));
}

/** Takes a signed-out account off the list, which frees its place. */
export const forgetAccount = (slot: number) => store(listAccounts().filter((a) => a.slot !== slot || a.refreshToken !== null));

/** Every place is taken, so another account cannot be added. */
export class TooManyAccounts extends Error {}

function setCookie(slot: number, token: string, maxAge: number) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${accessCookie(slot)}=${token}; Path=${accountPath(slot)}; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function readAccessToken(slot: number): string | null {
  return document.cookie.split('; ').find((c) => c.startsWith(`${accessCookie(slot)}=`))?.split('=')[1] ?? null;
}

/** Without the client's interceptors: these calls carry no access token, and each reads the status itself. */
const post = <T = unknown>(path: string, body: unknown) => axios.post<T>(path, body, { validateStatus: () => true });

/** Returns the slot, or null when the credentials are refused. The same account keeps its slot. */
export async function signIn(tenant: string, loginId: string, password: string): Promise<number | null> {
  const answer = await post<Envelope<TokenResponse>>('/api/auth/login', { tenant, loginId, password });
  if (answer.status === 401 || answer.status === 400) return null;
  if (answer.status !== 200) throw new Error(`login answered ${answer.status}`);
  const { data } = answer.data;
  const others = listAccounts().filter((a) => a.tenant !== tenant || a.loginId !== loginId);
  const known = listAccounts().find((a) => a.tenant === tenant && a.loginId === loginId);
  let slot = known?.slot ?? 0;
  if (!known) while (others.some((a) => a.slot === slot)) slot++;
  if (slot >= MAX_ACCOUNTS) throw new TooManyAccounts();
  store([...others, { slot, tenant, loginId, displayName: data.displayName, refreshToken: data.refreshToken }]);
  setCookie(slot, data.accessToken, data.expiresIn);
  return slot;
}

const running = new Map<number, Promise<string | null>>();

/** One refresh at a time per account, across browser tabs too: spending a refresh token twice revokes it. */
export function refresh(slot: number, rejected: string | null): Promise<string | null> {
  const current = running.get(slot);
  if (current) return current;
  const renew = async () => navigator.locks.request(`cargo-pilot.refresh.${slot}`, async () => {
      const latest = readAccessToken(slot);
      if (latest && latest !== rejected) return latest;
      const account = listAccounts().find((a) => a.slot === slot);
      if (!account?.refreshToken) return null;
      const answer = await post<Envelope<TokenResponse>>('/api/auth/refresh', { tenant: account.tenant, refreshToken: account.refreshToken });
      if (answer.status === 401) {
        update(slot, { refreshToken: null });
        setCookie(slot, '', 0);
        return null;
      }
      if (answer.status !== 200) throw new Error(`refresh answered ${answer.status}`);
      const { data } = answer.data;
      update(slot, { refreshToken: data.refreshToken });
      setCookie(slot, data.accessToken, data.expiresIn);
      return data.accessToken;
    });
  const started = renew().finally(() => running.delete(slot));
  running.set(slot, started);
  return started;
}

/** As Google: only all accounts at once. They stay in the chooser, signed out. */
export async function signOutAll() {
  await Promise.allSettled(
    listAccounts().filter((a) => a.refreshToken).map((a) => post('/api/auth/logout', { tenant: a.tenant, refreshToken: a.refreshToken })),
  );
  for (const a of listAccounts()) setCookie(a.slot, '', 0);
  store(listAccounts().map((a) => ({ ...a, refreshToken: null })));
}
