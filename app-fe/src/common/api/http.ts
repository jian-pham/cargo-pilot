import axios, { type AxiosInstance, type InternalAxiosRequestConfig, isAxiosError } from 'axios';
import { noteCall } from '../failures/actions';
import { ApiFailure, failureOf } from './failure';
import type { SaveKey } from './saveKey';
import type { Envelope, PageQuery } from './types';

export { ApiFailure, failureOf, statusOf, traceOf } from './failure';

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

/** What every call carries: the token, the language of the page, and the screen that it comes from. */
const prepare = (session: Session) => async (config: InternalAxiosRequestConfig) => {
  const token = await session.token() ?? ((await session.resume()) ? await session.token() : null);
  if (!token) return session.leave();
  config.headers.set('Authorization', `Bearer ${token}`);
  config.headers.set('Accept-Language', document.documentElement.lang);
  const screen = session.screen?.();
  if (screen) config.headers.set('X-Screen', screen);
  const { accepted }: Config = config;
  if (accepted) config.headers.set('Accepted-Warnings', accepted.join(','));
  return config;
};

/** By which choices of the company the screen was drawn. The backend refuses a save or a deletion for which others count by now (ADR 0040). */
const seenHeader = (seen?: Record<string, string>) => (seen ? { 'Seen-Choices': Object.entries(seen).map(([name, choice]) => `${name}=${choice}`).join(',') } : {});

/** Sends a refused call again where that helps: with a new token, or with the warnings that the user passes over. Otherwise it throws. */
const recovery = (http: AxiosInstance, session: Session) => async (error: unknown) => {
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
  const { code, fields } = failure.error;
  // Another rule may warn the second time, so each answer asks again for what is new.
  if (code === 'warningsToAccept' && session.accept && await session.accept(fields.map(({ message }) => message))) {
    const again: Config = { ...config, accepted: [...(config.accepted ?? []), ...fields.map((field) => acceptedAs(field.code))] };
    return http.request(again);
  }
  throw failure;
};

/**
 * Every browser call to the backend goes through what this returns: it attaches, renews and gives up on the token.
 * A success is the backend's Envelope; a refusal is thrown as ApiFailure.
 */
export function createApi(baseURL: string, session: Session) {
  const http = axios.create({ baseURL });
  const noted = ({ method = 'get', url = '' }: InternalAxiosRequestConfig, status: number) => noteCall(method, baseURL + url, status);
  const recover = recovery(http, session);

  http.interceptors.request.use(prepare(session));
  http.interceptors.response.use((answer) => { noted(answer.config, answer.status); return answer; }, async (error: unknown) => {
    if (isAxiosError(error) && error.config) noted(error.config, error.response?.status ?? 0);
    return recover(error);
  });

  return {
    get: async <T>(path: string, query?: PageQuery) => (await http.get<Envelope<T>>(path, { params: query })).data,
    post: async <T>(path: string, body: object = {}) => (await http.post<Envelope<T>>(path, body)).data,
    /** For a call that creates a record or saves several. The backend refuses it without the key. */
    create: async <T>(path: string, body: object, key: SaveKey, seen?: Record<string, string>) => {
      try {
        const { data } = await http.post<Envelope<T>>(path, body, { headers: { 'Idempotency-Key': key.value, ...seenHeader(seen) } });
        key.saved();
        return data;
      } catch (error) {
        if (error instanceof ApiFailure) key.refused(error.error.code);
        throw error;
      }
    },
    put: async <T>(path: string, body: object, seen?: Record<string, string>) => (await http.put<Envelope<T>>(path, body, { headers: seenHeader(seen) })).data,
    /** Answers nothing. */
    delete: async (path: string, seen?: Record<string, string>) => { await http.delete(path, { headers: seenHeader(seen) }); },
  };
}
