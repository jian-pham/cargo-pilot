'use client';
import { useState } from 'react';

/** What stands in the editors of a row, by the key of its column. */
export type Typed = Record<string, string>;
type Choice = { value: string; label: string };
/** How gridnova edits a column. Text, unless one of `number`, `options` and `tree` says otherwise. */
export type ColumnEdit<T> = {
  /** What the editor starts with. */
  value: (row: T) => string;
  number?: true;
  options?: (row: T) => Choice[];
  /** Two levels, of which only the lower one can be chosen. A branch without `options` can be chosen itself. */
  tree?: (row: T) => (Choice & { options?: Choice[] })[];
  required?: true;
  /** The longest text. */
  most?: number;
  upperCase?: true;
  /** Our own check of what is not empty: a key of `fieldErrors`. */
  check?: (value: string, row: T) => string | undefined;
  /** Leave it out where every row has the field. */
  when?: (row: T, isNew: boolean) => boolean;
  /** What the backend calls the field, when that is not the key of the column. */
  field?: string;
  /** The row with that value, so that the cell shows it in its usual look while it is being saved. */
  put?: (row: T, value: string) => T;
};

/** The key of a row that is not saved yet. */
export const NEW_ROW = 'NEW';
type Job<T> = { key: string | number; /** A new row, and where it stands. */ blank?: { row: T; at: (rows: T[]) => number } };
type Options<T> = {
  /** What the list shows, such as its search. When that changes, the open row is left, after a question if something was typed. */
  scope: string;
  /** Resolves when the list has the new values. For a new row it gives the key that the row has then. */
  save: (row: T, typed: Typed, isNew: boolean) => Promise<string | number | void>;
};
export type RowEditing<T> = Options<T> & {
  job: Job<T> | null;
  /** Waits until the open row is saved. */
  next: Job<T> | null;
  /** While a row is open, its own switches and "New" rest. */
  active: boolean;
  isNew: boolean;
  open: (key: string | number) => void;
  /** Without `at` the new row is the first one. */
  add: (row: T, at?: (rows: T[]) => number) => void;
  /** For the list only. */
  done: () => void; stay: () => void; restart: () => void;
};

/** Which row of a `CargoListGrid` is edited in the grid itself (ADR 0026). One at a time. */
export function useRowEditing<T>(options: Options<T>): RowEditing<T> {
  const [{ job, next }, set] = useState<{ job: Job<T> | null; next: Job<T> | null }>({ job: null, next: null });
  const ask = (wanted: Job<T>) => set((now) => (now.job ? { ...now, next: wanted } : { job: wanted, next: null }));
  return {
    ...options, job, next, active: job !== null, isNew: job?.blank !== undefined,
    open: (key) => ask({ key }),
    add: (row, at = () => 0) => ask({ key: NEW_ROW, blank: { row, at } }),
    done: () => set((now) => ({ job: now.next, next: null })),
    stay: () => set((now) => ({ ...now, next: null })),
    restart: () => set((now) => ({ job: now.job && { key: now.job.key }, next: null })),
  };
}
