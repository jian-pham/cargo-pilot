import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Providers } from '@/common/Providers';
import { Shell } from '@/shell/Shell';
import { matchRoute, queriesFor } from '@/shell/routes';
import { serverFetcher } from '@/common/server';

/**
 * Loads the shell and the first screen's data on the server. A failed or skipped load is not an error: the
 * query is left out and the browser, which can renew the token, loads it instead.
 */
export default async function ShellLayout({ children, params }: { children: ReactNode; params: Promise<{ slot: string }> }) {
  const slot = (await params).slot;
  if (!/^\d$/.test(slot)) notFound();
  const client = new QueryClient();
  const get = await serverFetcher(Number(slot));
  if (get) {
    const route = matchRoute((await headers()).get('x-app-path') ?? '/');
    await Promise.all(queriesFor(route, get).map((q) => client.prefetchQuery({ ...q, retry: false } as Parameters<typeof client.prefetchQuery>[0])));
  }
  return (
    <Providers>
      <HydrationBoundary state={dehydrate(client)}>
        <Shell slot={Number(slot)}>{children}</Shell>
      </HydrationBoundary>
    </Providers>
  );
}
