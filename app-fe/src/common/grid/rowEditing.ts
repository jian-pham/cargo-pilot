'use client';
import { useCallback, useRef, useState } from 'react';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import type { TableChanges } from './tableEditing';

/** What stands in the editors of a row, by the key of its column. */
export type Typed = Record<string, string>;
type Choice = { value: string; label: string };
/** How gridnova edits a column. Text, unless `options` or `tree` says otherwise. */
export type ColumnEdit<T> = {
  /** What the editor starts with. */
  value: (row: T) => string;
  options?: (row: T) => Choice[];
  /** Two levels, of which only the lower one can be chosen. A branch without `options` can be chosen itself. */
  tree?: (row: T) => (Choice & { options?: Choice[] })[];
  /** The value is `namesText`: a name for each language of `options`. This is what the select of the languages is called. */
  names?: string;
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
type Job<T> = { key: string | number; /** Where the keyboard goes. Otherwise to the first field. */ column?: string; /** A new row, and where it stands. */ blank?: { row: T; at: (rows: T[]) => number } };
type Options<T> = {
  /** What the list shows, such as its search. When that changes, the open row is left, after a question if something was typed. */
  scope: string;
  /** Resolves when the list has the new values. For a new row it gives the key that the row has then. */
  save: (row: T, typed: Typed, isNew: boolean) => Promise<string | number | void>;
  /** Leave it out where every row can be changed. */
  canEdit?: (row: T) => boolean;
  /** For a record that has more than the table shows: opens its form, which then takes the place of the editors in the row. */
  form?: (row: T) => (() => void) | undefined;
  /** It lies over the list, so it closes when a row is opened. */
  panel?: PanelState;
};
export type RowEditing<T> = Options<T> & {
  job: Job<T> | null;
  /** Waits until the open row is saved. */
  next: Job<T> | null;
  /** While a row is open, its own switches and "New" rest. */
  active: boolean;
  /** The open row is on its way to the backend. */
  saving: boolean;
  /** The key of the row that the user is on: pressed, reached with the arrow keys, or edited last. */
  chosen: string | null;
  isNew: boolean;
  open: (key: string | number, column?: string) => void;
  /** Opens the row, or the form of its record. False where it cannot be changed. */
  edit: (row: T, key: string | number, column?: string) => boolean;
  /** Without `at` the new row is the first one. */
  add: (row: T, at?: (rows: T[]) => number) => void;
  /** Saves the open row, or gives it up. False when something in it is wrong, so that it stays open. */
  finish: (cancel?: boolean) => boolean;
  /** Closed rows wait in the table until all are saved together: `useTableEditing`. */
  table?: TableChanges<T>;
  /** For the list only. `done` may name the row that the user is on then. */
  done: (key?: string | number | null) => void; stay: () => void; restart: () => void; choose: (key: string | null) => void;
  bind: (finish: (cancel: boolean) => boolean) => () => void;
};

/** Which row of a `CargoListGrid` is edited in the grid itself (ADR 0026). One at a time, and each is saved alone. A new screen takes `useTableEditing`. */
export function useRowEditing<T>(options: Options<T>): RowEditing<T> {
  const [{ job, next }, set] = useState<{ job: Job<T> | null; next: Job<T> | null }>({ job: null, next: null });
  const [saving, setSaving] = useState(false);
  const [chosen, choose] = useState<string | null>(null);
  /** The grid, which alone can close a row. */
  const grid = useRef<((cancel: boolean) => boolean) | null>(null);
  const bind = useCallback((finish: (cancel: boolean) => boolean) => { grid.current = finish; return () => { grid.current = null; }; }, []);
  const finish = useCallback((cancel = false) => grid.current?.(cancel) ?? false, []);
  const ask = (wanted: Job<T>) => {
    if (options.panel?.id) options.panel.close();
    set((now) => (now.job ? { ...now, next: wanted } : { job: wanted, next: null }));
  };
  const open = (key: string | number, column?: string) => ask({ key, column });
  return {
    ...options, job, next, active: job !== null, saving, chosen, isNew: job?.blank !== undefined, choose, bind, finish,
    save: async (...row) => { setSaving(true); try { return await options.save(...row); } finally { setSaving(false); } },
    open,
    edit: (row, key, column) => {
      if (!(options.canEdit?.(row) ?? true)) return false;
      const form = options.form?.(row);
      if (form) form(); else open(key, column);
      return true;
    },
    add: (row, at = () => 0) => ask({ key: NEW_ROW, blank: { row, at } }),
    done: (key) => { if (key != null) choose(String(key)); set((now) => ({ job: now.next, next: null })); },
    stay: () => set((now) => ({ ...now, next: null })),
    restart: () => set((now) => ({ job: now.job && { key: now.job.key }, next: null })),
  };
}
