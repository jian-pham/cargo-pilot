import type { ComponentType } from 'react';
import type { Envelope, Fetcher } from '../api/types';

/** `search` is what the address of this tab says after the `?`; a list reads it with `parseListSearch`. */
export type ScreenProps = { id: string; search: string; tabKey: string; canWrite: boolean };

/**
 * One screen, as its module declares it in `screens.ts`. The server reads the declaration too, so `screens.ts` must
 * not be a 'use client' file, and the component must come from one.
 */
export type Screen = {
  /** The backend program the user needs; its code is also the address. null: the home screen, for any signed-in user. */
  program: string | null;
  /** Opens without a permission, although it has a code. Only for the trial screens. */
  open?: true;
  /** Shows one record, `id` being its number or `new`. Otherwise the program's list, and `id` is empty. */
  record?: true;
  /** The permission that turns on `canWrite`. */
  write?: string;
  /** What the server loads so the first HTML already holds the screen's data. */
  queries?: (get: Fetcher, id: string, search: string) => { queryKey: readonly unknown[]; queryFn: () => Promise<Envelope<unknown>> }[];
  component: ComponentType<ScreenProps>;
};
