import type { ComponentType } from 'react';
import type { Envelope, Fetcher } from '../api/types';
import type { ScreenButton } from '../buttons/types';
import { parseOpen } from './address';

/** `search` is what the address of this tab says after the `?`; a list reads it with `parseListSearch`. */
export type ScreenProps = { id: string; search: string; tabKey: string;
  /** Whether this user has a control of this screen, such as `partner:write`. Draw only what it allows; the backend refuses the rest. */
  can: (control: string) => boolean;
  /** What was set for this screen besides New, Edit and Save. `PageButtons` and `useRowButtons` draw them. */
  buttons: ScreenButton[];
};

/** What the server loads for the record beside a list (ADR 0026): nothing when none is open, or a new one. */
export function opened<T>(search: string, query: (id: string) => T): T[] {
  const id = parseOpen(search);
  return id === '' || id === 'new' ? [] : [query(id)];
}

/**
 * One page, as the `index.ts` of its folder declares it. `src/shell/pages.ts` gives it its name, and the database says which program opens it. The server reads the
 * declaration too, so `index.ts` must not be a 'use client' file, and the component must come from one.
 */
export type Page = {
  component: ComponentType<ScreenProps>;
  /** What the server loads so the first HTML already holds the page's data. `id` is empty for a list. */
  queries?: (get: Fetcher, id: string, search: string) => { queryKey: readonly unknown[]; queryFn: () => Promise<Envelope<unknown>> }[];
  /** Opens for any signed-in user, although it has a code: it is no program of the backend, and no role gives it. */
  open?: true;
  /** The name of such a page, a key in `shell.json`. The backend names every other one. */
  title?: 'profile';
  /** The file in `messages` whose texts name its fields and columns. A page that has it can be set up by the company (02-design/screen-setup.md). */
  names?: 'location' | 'partner';
  /** Its form for a new record without the panel around it, to set up the fields. */
  form?: ComponentType;
};
