import axios, { type InternalAxiosRequestConfig, isAxiosError } from 'axios';
import { readAccessToken, refresh } from '../auth/accounts';
import { parseAddress } from '../navigation/address';
import type { ApiError, Envelope, PageQuery } from './types';

export class ApiFailure extends Error {
  constructor(readonly error: ApiError) {
    super(error.detail);
  }
}

export const slotOfPage = () => parseAddress(location.pathname).account ?? 0;

type Config = InternalAxiosRequestConfig & { renewed?: boolean };

const http = axios.create({ baseURL: '/api' });

/** Leaves the page, so the caller never gets an answer. */
function toLogin(): Promise<never> {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load drops the data of the signed-out account
  location.assign(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
  return new Promise(() => {});
}

http.interceptors.request.use(async (config) => {
  const slot = slotOfPage();
  const token = readAccessToken(slot) ?? (await refresh(slot, null));
  if (!token) return toLogin();
  config.headers.set('Authorization', `Bearer ${token}`);
  config.headers.set('Accept-Language', document.documentElement.lang);
  return config;
});

http.interceptors.response.use(undefined, async (error: unknown) => {
  // No answer at all: a network failure, which the query may try again.
  if (!isAxiosError(error) || !error.response || !error.config) throw error;
  const config: Config = error.config;
  const { status, data } = error.response;
  if (status === 401) {
    const rejected = String(config.headers.get('Authorization')).slice('Bearer '.length);
    if (config.renewed || !(await refresh(slotOfPage(), rejected))) return toLogin();
    const again: Config = { ...config, renewed: true };
    return http.request(again);
  }
  const known = typeof data === 'object' && data !== null && 'code' in data;
  throw new ApiFailure(known ? (data as ApiError) : { status, code: 'unknown', message: '', detail: '', fields: [] });
});

/**
 * Every browser call to the backend goes through here: it attaches, renews and gives up on the token.
 * A success is the backend's Envelope; a refusal is thrown as ApiFailure.
 */
export const api = {
  get: async <T>(path: string, query?: PageQuery) => (await http.get<Envelope<T>>(path, { params: query })).data,
  post: async <T>(path: string, body: object) => (await http.post<Envelope<T>>(path, body)).data,
  put: async <T>(path: string, body: object) => (await http.put<Envelope<T>>(path, body)).data,
};
