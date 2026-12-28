import axios, { AxiosError, type AxiosAdapter, type AxiosResponse } from 'axios';

/** One answer: a body with status 200, a refusal, no answer at all, or one that never comes. */
export type Answer = { status?: number; body: unknown; headers?: Record<string, string> } | 'offline' | 'never';
export type Call = { query: Record<string, unknown>; body: Record<string, unknown> };
/** By method and path, such as `GET /partners/5`. */
export type Backend = Record<string, Answer | ((call: Call) => Answer)>;

let answers: Backend = {};
export const resetBackend = (next: Backend = {}) => { answers = next; };

const adapter: AxiosAdapter = async (config) => {
  const path = `${config.baseURL ?? ''}${config.url ?? ''}`.replace(/^\/api/, '');
  const key = `${(config.method ?? 'get').toUpperCase()} ${path}`;
  const found = answers[key];
  const answer = typeof found === 'function'
    ? found({ query: (config.params ?? {}) as Call['query'], body: typeof config.data === 'string' ? JSON.parse(config.data) as Call['body'] : {} })
    : found;
  if (answer === undefined) throw new Error(`The story has no answer for ${key}`);
  if (answer === 'never') return new Promise(() => {});
  if (answer === 'offline') throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
  const response: AxiosResponse = { data: answer.body, status: answer.status ?? 200, statusText: '', headers: answer.headers ?? {}, config };
  if (config.validateStatus && !config.validateStatus(response.status)) throw new AxiosError(`Status ${response.status}`, undefined, config, null, response);
  return response;
};

axios.defaults.adapter = adapter;
