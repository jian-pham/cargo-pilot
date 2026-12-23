'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { ApiFailure } from './client';

const CACHE = 5 * 60_000;

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // A refusal will not change by asking again; a network failure might.
          // An answer is reused for five minutes, in memory only: a reload or another account starts empty.
          queries: { staleTime: CACHE, gcTime: CACHE, retry: (count, error) => !(error instanceof ApiFailure) && count < 2 },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
