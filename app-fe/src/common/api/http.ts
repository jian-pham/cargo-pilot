import axios, { type InternalAxiosRequestConfig, isAxiosError } from 'axios';
import type { ApiError, Envelope, PageQuery } from './types';

export class ApiFailure extends Error {
  constructor(readonly error: ApiError) {
    super(error.detail);
  }
}

/** The status the backend refused with, or null when there was no answer. */
export const statusOf = (error: unknown) => (error instanceof ApiFailure ? error.error.status : null);

/** What the user can solve, alone or with an administrator, is a warning. The rest is an error. */
export const toneOf = (status: number | null) => (status === 401 || status === 403 || status === 409 ? 'warning' : 'error');

/** Where a client gets its access token. Tenants and system administrators each keep it in their own way. */
export type Session = {
  token: () => Promise<string | null>;
  /** A new token instead of the one the backend refused, or null when the session is over. */
  renew: (rejected: string) => Promise<string | null>;
  /** Leaves the page, so the caller never gets an answer. */
  leave: () => Promise<never>;
  /** The code of the screen that calls, for the history. A client without screens leaves it out. */
  screen?: () => string | null;
  /** Asks the user whether to save although rules of the program warn (02-design/logic.md). Left out where no record has such rules. */
  accept?: (warnings: string[]) => Promise<boolean>;
};

type Config = InternalAxiosRequestConfig & { renewed?: boolean; /** The rules that the user passes over. */ accepted?: string[] };
const RULE = 'rule:';

/**
 * Every browser call to the backend goes through what this returns: it attaches, renews and gives up on the token.
 * A success is the backend's Envelope; a refusal is thrown as ApiFailure.
 */
export function createApi(baseURL: string, session: Session) {
  const http = axios.create({ baseURL });

  http.interceptors.request.use(async (config) => {
    const token = await session.token();
    if (!token) return session.leave();
    config.headers.set('Authorization', `Bearer ${token}`);
    config.headers.set('Accept-Language', document.documentElement.lang);
    const screen = session.screen?.();
    if (screen) config.headers.set('X-Screen', screen);
    const { accepted }: Config = config;
    if (accepted) config.headers.set('Accepted-Warnings', accepted.join(','));
    return config;
  });

  http.interceptors.response.use(undefined, async (error: unknown) => {
    // No answer at all: a network failure, which the query may try again.
    if (!isAxiosError(error) || !error.response || !error.config) throw error;
    const config: Config = error.config;
    const { status, data } = error.response;
    if (status === 401) {
      const rejected = String(config.headers.get('Authorization')).slice('Bearer '.length);
      if (config.renewed || !(await session.renew(rejected))) return session.leave();
      const again: Config = { ...config, renewed: true };
      return http.request(again);
    }
    const known = typeof data === 'object' && data !== null && 'code' in data ? (data as ApiError) : null;
    if (known?.code === 'warningsToAccept' && session.accept) {
      // Another rule may warn the second time, so each answer asks again for what is new.
      if (await session.accept(known.fields.map(({ message }) => message))) {
        const again: Config = { ...config, accepted: [...(config.accepted ?? []), ...known.fields.map(({ code }) => code.slice(RULE.length))] };
        return http.request(again);
      }
    }
    throw new ApiFailure(known ?? { status, code: 'unknown', message: '', detail: '', fields: [] });
  });

  return {
    get: async <T>(path: string, query?: PageQuery) => (await http.get<Envelope<T>>(path, { params: query })).data,
    post: async <T>(path: string, body: object = {}) => (await http.post<Envelope<T>>(path, body)).data,
    put: async <T>(path: string, body: object) => (await http.put<Envelope<T>>(path, body)).data,
    /** Answers nothing. */
    delete: async (path: string) => { await http.delete(path); },
  };
}
