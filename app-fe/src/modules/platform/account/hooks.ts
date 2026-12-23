'use client';
import { useMemo, useSyncExternalStore } from 'react';
import { type Account, listAccounts, subscribeAccounts } from '@/common/auth/accounts';

const never = () => () => {};

/** False in the HTML of the server and until the page has its scripts. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

/** The accounts of this browser, up to date when another tab signs in or out. Empty until the page is hydrated. */
export function useAccounts(): Account[] {
  // As text, because React compares what it gets, and a new list is never equal to the last one.
  const text = useSyncExternalStore(subscribeAccounts, () => JSON.stringify(listAccounts()), () => '[]');
  return useMemo(() => JSON.parse(text) as Account[], [text]);
}
