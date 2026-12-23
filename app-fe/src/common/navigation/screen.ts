import type { ComponentType } from 'react';
import type { Envelope, Fetcher } from '../api/types';

export type ScreenProps = { id: string; tabKey: string; canWrite: boolean };

/**
 * One screen, as its module declares it in `screens.ts`. The server reads the declaration too, so `screens.ts` must
 * not be a 'use client' file, and the component must come from one.
 */
export type Screen = {
  /** Matches the whole path, without the account. Its first group, if any, is the `id` given to the screen. */
  path: RegExp;
  /** The backend program the user needs. null: any signed-in user. */
  program: string | null;
  /** The permission that turns on `canWrite`. */
  write?: string;
  /** What the server loads so the first HTML already holds the screen's data. */
  queries?: (get: Fetcher, id: string) => { queryKey: readonly unknown[]; queryFn: () => Promise<Envelope<unknown>> }[];
  component: ComponentType<ScreenProps>;
};
