import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { Providers } from '@/common/api/Providers';
import { parseTheme } from '@/common/components/preferences/theme';
import { formatAddress, tabOfUrl, urlOfTab } from '@/common/navigation/address';
import { requestAddress } from '@/common/navigation/request';
import { contextQuery } from '@/modules/platform/queries';
import { Shell } from '@/shell/Shell';
import { matchRoute, queriesFor } from '@/shell/routes';
import { serverFetcher } from '@/common/api/server';
import { serverContext } from '@/modules/platform/server';

/**
 * Loads the shell and the first screen's data on the server. A failed or skipped load is not an error: the
 * query is left out and the browser, which can renew the token, loads it instead.
 */
export default async function ShellLayout({ children }: { children: ReactNode }) {
  const address = await requestAddress();
  const { account, search } = address;
  if (account === null) notFound();
  const client = new QueryClient();
  const get = await serverFetcher(account);
  if (get) {
    // The page of a program is in the answer, so it comes first.
    const context = await serverContext(account);
    if (context) client.setQueryData(contextQuery(get).queryKey, context);
    const programs = context?.data.programs ?? [];
    const tab = tabOfUrl(address.tab, programs);
    // An address with the code leads to the one with the url.
    if (urlOfTab(tab, programs) !== address.tab) redirect(formatAddress({ ...address, tab: urlOfTab(tab, programs) }));
    await Promise.all(queriesFor(matchRoute(tab, programs), search, get).map((q) => client.prefetchQuery({ ...q, retry: false })));
  }
  const chosen = await cookies();
  return (
    <Providers>
      <HydrationBoundary state={dehydrate(client)}>
        <Shell slot={account} theme={parseTheme(chosen.get('theme')?.value)} wideMenu={chosen.get('menu')?.value !== 'small'}>{children}</Shell>
      </HydrationBoundary>
    </Providers>
  );
}
