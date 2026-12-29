import { ApiFailure } from '@/common/api/failure';

/** A row as the grid holds it. What is typed goes into `typed`, by the key of its column, never into the record of the query cache. */
export type TableLine<T> = { row: T; typed: Record<string, string>; isNew?: true };
/** A row that is not saved yet. `row` is the record with what was typed. The line stays the same object, so that the grid keeps its editor and its undo. */
export type Draft<T> = { key: string; line: TableLine<T>; row: T; /** Saving deletes it. */ deleted?: true };
/** What is wrong with one field of a row. The field `version` stands for the whole row. */
type Refusal = { field: string; code: string; message: string };
/** By the key of the row. */
export type Refused = Record<string, Refusal[]>;
/** A row after some of its cells were changed. */
export type Changed<T> = { line: TableLine<T>; row: T; /** Nothing differs from what the backend has. */ same: boolean; fields: string[] };
/** Everything that waits. `before` has the rows of `changed` as the backend has them. */
export type TableChanges<T> = { added: T[]; changed: T[]; before: T[]; deleted: T[] };
type Sorted<T> = Record<'added' | 'changed' | 'deleted', Draft<T>[]>;

export const stateOfDraft = <T,>({ line, deleted }: Draft<T>) => (line.isNew ? 'added' as const : deleted ? 'deleted' as const : 'changed' as const);

/** By what saving does with them, each in the order in which they are sent. */
export const sortedDrafts = <T,>(drafts: Draft<T>[]): Sorted<T> => ({
  added: drafts.filter(({ line }) => line.isNew),
  changed: drafts.filter((draft) => !draft.line.isNew && !draft.deleted),
  deleted: drafts.filter((draft) => draft.deleted),
});

export function changesOf<T>({ added, changed, deleted }: Sorted<T>): TableChanges<T> {
  const rowsOf = (drafts: Draft<T>[]) => drafts.map(({ row }) => row);
  return { added: rowsOf(added), changed: rowsOf(changed), before: changed.map(({ line }) => line.row), deleted: rowsOf(deleted) };
}

/** What the backend refused, by the rows that were sent. */
export function refusalsOf<T>(error: unknown, lists: Sorted<T>) {
  const refused: Refused = {};
  if (!(error instanceof ApiFailure)) return refused;
  for (const { name, code, message } of error.error.fields) {
    const [, list, at, field] = /^(added|changed|deleted)\[(\d+)\]\.(\w+)(?:[.[].*)?$/.exec(name) ?? [];
    const draft = list && lists[list as keyof Sorted<T>][Number(at)];
    // The code that a row shall get is typed where its code stands.
    if (draft) (refused[draft.key] ??= []).push({ field: field === 'newCode' ? 'code' : field!, code, message });
  }
  return refused;
}

/** The refusals of the rows that still wait, without those that are `settled`. */
export function refusalsLeft<T>(refused: Refused, drafts: Draft<T>[], settled: (key: string, field: string) => boolean): Refused {
  return Object.fromEntries(Object.entries(refused).flatMap(([key, fields]) => {
    const still = drafts.some((draft) => draft.key === key) ? fields.filter(({ field }) => !settled(key, field)) : [];
    return still.length ? [[key, still]] : [];
  }));
}

/** The drafts after cells were changed, and which fields those were by the key of their row. A row that is as the backend has it waits no longer. */
export function withChanged<T>(drafts: Draft<T>[], rows: Changed<T>[], rowKey: (row: T) => string) {
  let next = drafts;
  const fields = new Map<string, string[]>();
  for (const { line, row, same, fields: touched } of rows) {
    const key = rowKey(line.row);
    const old = next.find((draft) => draft.key === key);
    if (old?.deleted) continue;
    fields.set(key, touched);
    if (same && !line.isNew) next = next.filter((draft) => draft !== old);
    else next = old ? next.map((draft) => (draft === old ? { key, line, row } : draft)) : [...next, { key, line, row }];
  }
  return { next, fields };
}

/** The lines of the page. Changed rows that are not on it stand first, so nothing unsaved is ever out of sight. */
export function linesWith<T>(drafts: Draft<T>[], rows: T[], rowKey: (row: T) => string): TableLine<T>[] {
  const waiting = new Map(drafts.map((draft) => [draft.key, draft.line]));
  const here = new Set(rows.map(rowKey));
  return [...drafts.filter(({ key }) => !here.has(key)).map(({ line }) => line), ...rows.map((row) => waiting.get(rowKey(row)) ?? { row, typed: {} })];
}
