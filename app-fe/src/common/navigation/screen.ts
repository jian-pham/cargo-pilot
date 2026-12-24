import type { ComponentType } from 'react';
import type { Envelope, Fetcher } from '../api/types';
import { parseOpen } from './address';

/** `search` is what the address of this tab says after the `?`; a list reads it with `parseListSearch`. */
export type ScreenProps = { id: string; search: string; tabKey: string;
  /** Whether this user has a control of this screen, such as `partner:write`. Draw only what it allows; the backend refuses the rest. */
  can: (control: string) => boolean;
};

/** What the server loads for the record beside a list (ADR 0026): nothing when none is open, or a new one. */
export function opened<T>(search: string, query: (id: string) => T): T[] {
  const id = parseOpen(search);
  return id === '' || id === 'new' ? [] : [query(id)];
}

/**
 * One screen, as its module declares it in `screens.ts`. The server reads the declaration too, so `screens.ts` must
 * not be a 'use client' file, and the component must come from one.
 */
export type Screen = {
  /** The backend program the user needs; its code is also the address. null: the home screen, for any signed-in user. */
  program: string | null;
  /** Opens for any signed-in user, although it has a code: it is no program of the backend, and no role gives it. */
  open?: true;
  /** The name of such a screen, a key in `shell.json`. The backend names every other one. */
  title?: 'profile';
  /** Shows one record, `id` being its number or `new`. Otherwise the program's list, and `id` is empty. */
  record?: true;
  /** What the server loads so the first HTML already holds the screen's data. */
  queries?: (get: Fetcher, id: string, search: string) => { queryKey: readonly unknown[]; queryFn: () => Promise<Envelope<unknown>> }[];
  component: ComponentType<ScreenProps>;
};
