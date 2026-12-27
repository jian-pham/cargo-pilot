import 'server-only';
import { cache } from 'react';
import { serverFetcher } from '@/common/api/server';
import { contextQuery } from './queries';

/** Who asks and what they may open, once for each request. Null without an answer: the browser, which can renew the token, asks again. */
export const serverContext = cache(async (account: number) => {
  const get = await serverFetcher(account);
  return get && contextQuery(get).queryFn().catch(() => null);
});
