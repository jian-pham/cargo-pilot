'use client';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { type ReactNode, useState } from 'react';
import { ApiFailure } from './failure';

const CACHE = 5 * 60_000;

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => {
    // A right can be taken away in the middle of work. The shell then learns what the user may still do, and hides the rest.
    const learn = (error: unknown) => {
      if (error instanceof ApiFailure && error.error.status === 403) void made.invalidateQueries({ queryKey: ['context'] });
    };
    const made: QueryClient = new QueryClient({
      // A context that is refused itself would ask for ever.
      queryCache: new QueryCache({ onError: (error, { queryKey }) => { if (queryKey[0] !== 'context') learn(error); } }),
      mutationCache: new MutationCache({ onError: learn }),
      defaultOptions: {
        // Otherwise a browser without a network waits without a word, and sends a write by itself when it is back.
        mutations: { networkMode: 'always' },
        // A refusal will not change by asking again; a network failure might.
        // An answer is reused for five minutes, in memory only: a reload or another account starts empty.
        queries: { networkMode: 'always', refetchOnReconnect: true, staleTime: CACHE, gcTime: CACHE, retry: (count, error) => !(error instanceof ApiFailure) && count < 2 },
      },
    });
    return made;
  });
  return (
    <QueryClientProvider client={client}>
      {children}
      {/* Shows what is cached and removes it. Nothing of it is in a production build. */}
      <ReactQueryDevtools buttonPosition="bottom-right" />
    </QueryClientProvider>
  );
}
