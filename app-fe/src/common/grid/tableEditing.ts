'use client';
import { useCallback, useRef, useState } from 'react';
import { ApiFailure } from '@/common/api/http';
import { type RowEditing, type Typed, useRowEditing } from './rowEditing';

/** A row that is not saved yet. `base` is the row as the backend had it, or null for a new one. */
type Draft<T> = { key: string; row: T; base: T | null };
/** What the backend said about one field of a row. The field `version` stands for the whole row. */
type Refusal = { field: string; code: string; message: string };
/** What a list needs to show changes that wait, and to send them (ADR 0030). */
export type TableChanges<T> = {
  count: number;
  sending: boolean;
  error: unknown;
  /** How many were saved last, until the next change. */
  saved: number | null;
  /** The rows of the page as they will be. What is not on this page stands first, so nothing unsaved is ever out of sight. */
  merge: (rows: T[]) => T[];
  stateOf: (key: string) => 'added' | 'changed' | undefined;
  refusals: { key: string; name: string; fields: Refusal[] }[];
  /** Closes the open row, then sends everything. */
  commit: () => void;
  discard: () => void;
  undo: (key: string) => void;
  /** Gives up the rows that somebody else changed first. The others stay. */
  dropStale: () => void;
};

type Options<T> = Pick<Parameters<typeof useRowEditing<T>>[0], 'scope' | 'panel'> & {
  /** Must be the same function at every drawing. A row from `asNew` needs a key of its own too. */
  rowKey: (row: T) => string;
  /** What messages call the row. */
  name: (row: T) => string;
  /** The row with what was typed. */
  apply: (row: T, typed: Typed) => T;
  /** Marks a new row, so that `rowKey` can tell it from the others. */
  asNew: (row: T, n: number) => T;
  /** Saves everything or nothing, and resolves when the list has the new values. A refusal names its rows: `added[0].code`, `changed[3].name`. */
  submit: (changes: { added: T[]; changed: T[] }) => Promise<unknown>;
};
const IDLE = { sending: false, error: null as unknown, saved: null as number | null, refused: {} as Record<string, Refusal[]> };

function refusalsOf<T>(error: unknown, added: Draft<T>[], changed: Draft<T>[]) {
  const refused: Record<string, Refusal[]> = {};
  if (!(error instanceof ApiFailure)) return refused;
  for (const { name, code, message } of error.error.fields) {
    const [, list, at, field] = /^(added|changed)\[(\d+)\]\.(\w+)$/.exec(name) ?? [];
    const draft = list && (list === 'added' ? added : changed)[Number(at)];
    if (draft) (refused[draft.key] ??= []).push({ field: field!, code, message });
  }
  return refused;
}

/** Rows of a `CargoListGrid` are changed one after the other, wait in the table, and are saved together. The default for a table that shows every field (ADR 0030). */
export function useTableEditing<T>({ scope, panel, rowKey, name, apply, asNew, submit }: Options<T>): RowEditing<T> & { table: TableChanges<T> } {
  const [drafts, setDrafts] = useState<Draft<T>[]>([]);
  const [{ sending, error, saved, refused }, setState] = useState(IDLE);
  /** The same as `drafts`, for what runs before the next drawing. */
  const kept = useRef(drafts);
  const count = useRef(0);
  /** The open row is being closed in order to send everything. */
  const wanted = useRef(false);

  function keep(next: Draft<T>[], ...touched: string[]) {
    kept.current = next;
    setDrafts(next);
    setState((now) => {
      const left = Object.fromEntries(Object.entries(now.refused).filter(([key]) => !touched.includes(key) && next.some((draft) => draft.key === key)));
      return { ...now, saved: null, refused: left, error: Object.keys(left).length ? now.error : null };
    });
  }
  const row = useRowEditing<T>({
    scope, panel,
    save: async (from, typed, isNew) => {
      const now = apply(from, typed);
      if (isNew) {
        const made = asNew(now, ++count.current);
        keep([{ key: rowKey(made), row: made, base: null }, ...kept.current]);
        return rowKey(made);
      }
      const key = rowKey(from);
      const old = kept.current.find((draft) => draft.key === key);
      const base = old ? old.base : from;
      if (base && JSON.stringify(base) === JSON.stringify(now)) keep(kept.current.filter((draft) => draft !== old), key);
      else if (old) keep(kept.current.map((draft) => (draft === old ? { ...old, row: now } : draft)), key);
      else keep([...kept.current, { key, row: now, base }], key);
      return key;
    },
  });

  async function send() {
    const added = kept.current.filter(({ base }) => !base);
    const changed = kept.current.filter(({ base }) => base);
    if (sending || !kept.current.length) return;
    setState({ ...IDLE, sending: true });
    try {
      await submit({ added: added.map((draft) => draft.row), changed: changed.map((draft) => draft.row) });
      kept.current = [];
      setDrafts([]);
      setState({ ...IDLE, saved: added.length + changed.length });
    } catch (failure) {
      setState({ ...IDLE, error: failure, refused: refusalsOf(failure, added, changed) });
    }
  }
  const merge = useCallback((rows: T[]) => {
    if (!drafts.length) return rows;
    const byKey = new Map(drafts.map((draft) => [draft.key, draft.row]));
    const here = new Set(rows.map(rowKey));
    return [...drafts.filter(({ key }) => !here.has(key)).map((draft) => draft.row), ...rows.map((one) => byKey.get(rowKey(one)) ?? one)];
  }, [drafts, rowKey]);

  return {
    ...row,
    // Nothing opens while the changes are on their way.
    edit: (...at) => sending || row.edit(...at),
    add: (...at) => { if (!sending) row.add(...at); },
    done: (key) => {
      row.done(key);
      if (!wanted.current) return;
      wanted.current = false;
      void send();
    },
    table: {
      count: drafts.length, sending, error, saved, merge,
      stateOf: (key) => { const draft = drafts.find((one) => one.key === key); return draft && (draft.base ? 'changed' : 'added'); },
      refusals: drafts.flatMap(({ key, row: one }) => (refused[key] ? [{ key, name: name(one), fields: refused[key] }] : [])),
      commit: () => {
        if (!row.active) return void send();
        wanted.current = true;
        // Something in the row is wrong: it stays open and says what.
        if (!row.finish()) wanted.current = false;
      },
      discard: () => { if (!sending) keep([]); },
      undo: (key) => { if (!sending) keep(kept.current.filter((draft) => draft.key !== key), key); },
      dropStale: () => keep(kept.current.filter(({ key }) => !refused[key]?.some(({ code }) => code === 'staleVersion'))),
    },
  };
}
