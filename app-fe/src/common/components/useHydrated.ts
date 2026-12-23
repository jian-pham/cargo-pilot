'use client';
import { useSyncExternalStore } from 'react';

const never = () => () => {};

/** False in the HTML of the server and until the page has its scripts. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);
