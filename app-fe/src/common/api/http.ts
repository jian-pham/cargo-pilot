import axios, { type AxiosResponse, type InternalAxiosRequestConfig, isAxiosError } from 'axios';
import { noteCall } from '../failures/actions';
import { noteTrace } from '../failures/trace';
import type { SaveKey } from './saveKey';
import type { ApiError, Envelope, PageQuery } from './types';

export class ApiFailure extends Error {
  /** `traceId` finds the lines of the backend about this call. */
  constructor(readonly error: ApiError, readonly traceId?: string) {
    super(error.detail);
    this.name = 'ApiFailure';
  }
}

/** Of any answer that is no success. What stands before the backend may send another body than a Problem. */
export function failureOf({ status, data, headers }: Pick<AxiosResponse<unknown>, 'status' | 'data' | 'headers'>) {
  const known = typeof data === 'object' && data !== null && 'code' in data ? (data as ApiError) : null;
  return new ApiFailure(known ?? { status, code: 'unknown', message: '', detail: '', fields: [] }, noteTrace(headers['x-trace-id']));
}

/** The status the backend refused with, or null when there was no answer. */
export const statusOf = (error: unknown) => (error instanceof ApiFailure ? error.error.status : null);

/** For a failure that only the log explains. A refusal explains itself. */
export const traceOf = (error: unknown) => (error instanceof ApiFailure && error.error.status >= 500 ? error.traceId : undefined);

/** What the user can solve, alone or with an administrator, is a warning. The rest is an error. */
export const toneOf = (status: number | null) => (status === 401 || status === 403 || status === 409 ? 'warning' : 'error');

/** Where a client gets its access token. Tenants and system administrators each keep it in their own way. */
export type Session = {
  token: () => Promise<string | null>;
  /** A new token instead of the one the backend refused, or null when the session is over. */
  renew: (rejected: string) => Promise<string | null>;
  /** Lets the same user sign in again on top of the page, when leaving it would lose what was typed. False: leave. */
  resume: () => Promise<boolean>;
  /** Leaves the page, so the caller never gets an answer. */
  leave: () => Promise<never>;
  /** The code of the screen that calls, for the history. A client without screens leaves it out. */
  screen?: () => string | null;
  /** Asks the user whether to save although something warns (02-design/logic.md). Left out where no record has warnings. */
  accept?: (warnings: string[]) => Promise<boolean>;
};

type Config = InternalAxiosRequestConfig & { renewed?: boolean; /** The warnings that the user passes over. */ accepted?: string[] };
const RULE = 'rule:';
/** What a warning is accepted by: the number of a rule, or the code of a check of ours. */
const acceptedAs = (code: string) => (code.startsWith(RULE) ? code.slice(RULE.length) : code);

/**
 * Every browser call to the backend goes through what this returns: it attaches, renews and gives up on the token.
 * A success is the backend's Envelope; a refusal is thrown as ApiFailure.
 */
export function createApi(baseURL: string, session: Session) {
  const http = axios.create({ baseURL });

  http.interceptors.request.use(async (config) => {
    const token = await session.token() ?? ((await session.resume()) ? await session.token() : null);
    if (!token) return session.leave();
    config.headers.set('Authorization', `Bearer ${token}`);
    config.headers.set('Accept-Language', document.documentElement.lang);
    const screen = session.screen?.();
    if (screen) config.headers.set('X-Screen', screen);
    const { accepted }: Config = config;
    if (accepted) config.headers.set('Accepted-Warnings', accepted.join(','));
    return config;
  });

  const noted = ({ method = 'get', url = '' }: InternalAxiosRequestConfig, status: number) => noteCall(method, baseURL + url, status);

  http.interceptors.response.use((answer) => { noted(answer.config, answer.status); return answer; }, async (error: unknown) => {
    if (isAxiosError(error) && error.config) noted(error.config, error.response?.status ?? 0);
    // No answer at all: a network failure, which the query may try again.
    if (!isAxiosError(error) || !error.response || !error.config) throw error;
    const config: Config = error.config;
    if (error.response.status === 401) {
      const rejected = String(config.headers.get('Authorization')).slice('Bearer '.length);
      if (config.renewed || !((await session.renew(rejected)) || (await session.resume()))) return session.leave();
      const again: Config = { ...config, renewed: true };
      return http.request(again);
    }
    const failure = failureOf(error.response);
    const known = failure.error;
    if (known.code === 'warningsToAccept' && session.accept) {
      // Another rule may warn the second time, so each answer asks again for what is new.
      if (await session.accept(known.fields.map(({ message }) => message))) {
        const again: Config = { ...config, accepted: [...(config.accepted ?? []), ...known.fields.map(({ code }) => acceptedAs(code))] };
        return http.request(again);
      }
    }
    throw failure;
  });

  return {
    get: async <T>(path: string, query?: PageQuery) => (await http.get<Envelope<T>>(path, { params: query })).data,
    post: async <T>(path: string, body: object = {}) => (await http.post<Envelope<T>>(path, body)).data,
    /** For a call that creates a record or saves several. The backend refuses it without the key. */
    create: async <T>(path: string, body: object, key: SaveKey) => {
      try {
        const { data } = await http.post<Envelope<T>>(path, body, { headers: { 'Idempotency-Key': key.value } });
        key.saved();
        return data;
      } catch (error) {
        if (error instanceof ApiFailure) key.refused(error.error.code);
        throw error;
      }
    },
    put: async <T>(path: string, body: object) => (await http.put<Envelope<T>>(path, body)).data,
    /** Answers nothing. */
    delete: async (path: string) => { await http.delete(path); },
  };
}
