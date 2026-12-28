'use client';
import axios from 'axios';
import { createApi, failureOf } from '@/common/api/http';
import { resume } from '@/common/api/resume';
import type { Envelope } from '@/common/api/types';

type Access = { accessToken: string; expiresIn: number };

/** In memory only: a reload asks for a new one with the cookie, which scripts cannot read. */
let access: string | null = null;
let running: Promise<string | null> | undefined;

const post = <T = unknown>(path: string, body: object = {}) => axios.post<T>(`/api/system/auth${path}`, body, { validateStatus: () => true });

/** False when the credentials are refused. */
export async function signIn(loginId: string, password: string): Promise<boolean> {
  const answer = await post<Envelope<Access>>('/login', { loginId, password });
  if (answer.status === 401 || answer.status === 400) return false;
  if (answer.status !== 200) throw failureOf(answer);
  access = answer.data.data.accessToken;
  return true;
}

/** One at a time, across the tabs of the browser too: spending a refresh token twice ends the session. */
function renew(): Promise<string | null> {
  if (running) return running;
  const ask = async () => {
    const answer = await post<Envelope<Access>>('/refresh');
    if (answer.status === 401) return (access = null);
    if (answer.status !== 200) throw failureOf(answer);
    return (access = answer.data.data.accessToken);
  };
  const started = (async () => navigator.locks.request('cargo-pilot.system', ask))().finally(() => { running = undefined; });
  running = started;
  return started;
}

export async function signOut() {
  await post('/logout').catch(() => {});
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops everything that was shown
  location.assign('/system/login');
}

/** Every call of a system screen. Paths are below /api/system. */
export const systemApi = createApi('/api/system', {
  token: async () => access ?? renew(),
  // Another call may have renewed it meanwhile.
  renew: async (rejected) => (access && access !== rejected ? access : renew()),
  resume,
  leave: () => {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops everything that was shown
    location.assign(`/system/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
    return new Promise(() => {});
  },
});
