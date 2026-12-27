'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ApiFailure } from '@/common/api/http';
import { type Question, type SaveQuestion, useSaveQuestion } from '@/common/components/saveQuestion';

/** A row as the grid holds it. What is typed goes into `typed`, by the key of its column, never into the record of the query cache. */
export type TableLine<T> = { row: T; typed: Record<string, string>; isNew?: true };
/** A row that is not saved yet. `row` is the record with what was typed. The line stays the same object, so that the grid keeps its editor and its undo. */
type Draft<T> = { key: string; line: TableLine<T>; row: T; /** Saving deletes it. */ deleted?: true };
/** What is wrong with one field of a row. The field `version` stands for the whole row. */
type Refusal = { field: string; code: string; message: string };
type Refused = Record<string, Refusal[]>;
/** A row after some of its cells were changed. */
export type Changed<T> = { line: TableLine<T>; row: T; /** Nothing differs from what the backend has. */ same: boolean; fields: string[] };
/** The grid, as far as saving needs it. */
type Cells = {
  /** Writes what stands in the open cell. */
  close: () => void;
  /** As if it was typed: marked, undone and checked like that. */
  write: (key: string, column: string, value: string) => void;
  /** What the rules of the columns say about each row that waits. */
  check: () => Refused;
  /** Shakes the table, goes to the first cell that was refused and says why there. */
  show: (refused: Refused) => void;
};

/** Everything that waits. `before` has the rows of `changed` as the backend has them. */
export type TableChanges<T> = { added: T[]; changed: T[]; before: T[]; deleted: T[] };

type Options<T> = {
  /** Must be the same function at every drawing. A row from `asNew` needs a key of its own too. */
  rowKey: (row: T) => string;
  /** What messages call the row. */
  name: (row: T) => string;
  /** An empty record that `rowKey` can tell from the others by its number. Leave it out where "New" does something else. */
  blank?: (n: number) => T;
  /** Saves everything or nothing, and resolves when the list has the new values. A refusal names its rows: `added[0].code`, `changed[3].name`. */
  submit: (changes: TableChanges<T>) => Promise<unknown>;
  /** Another question before saving than the usual one, which comes when this gives nothing. Asked once for the whole table. */
  question?: SaveQuestion | ((changes: TableChanges<T>) => SaveQuestion | undefined);
  /** For a table whose records can be deleted: whether this one can. It waits for Save like any other change. */
  canDelete?: (row: T) => boolean;
  /** What deleting means here, for the question before saving. */
  deleteText?: string;
};
const IDLE = { sending: false, error: null as unknown, refused: {} as Refused };

function refusalsOf<T>(error: unknown, lists: Record<string, Draft<T>[]>) {
  const refused: Refused = {};
  if (!(error instanceof ApiFailure)) return refused;
  for (const { name, code, message } of error.error.fields) {
    const [, list, at, field] = /^(added|changed|deleted)\[(\d+)\]\.(\w+)(?:[.[].*)?$/.exec(name) ?? [];
    const draft = list && lists[list]![Number(at)];
    // The code that a row shall get is typed where its code stands.
    if (draft) (refused[draft.key] ??= []).push({ field: field === 'newCode' ? 'code' : field!, code, message });
  }
  return refused;
}

/**
 * The cells of a `CargoListGrid` are edited like those of a spreadsheet. Changes wait in the table and are saved together (ADR 0030). The way
 * of every table that shows all fields. Give the result to the list as `table`, and to `TableButtons`.
 */
export function useTableEditing<T>({ rowKey, name, blank, submit, question, canDelete, deleteText }: Options<T>) {
  const t = useTranslations('common');
  const complete = useSaveQuestion();
  const [drafts, setDrafts] = useState<Draft<T>[]>([]);
  const [{ sending, error, refused }, setState] = useState(IDLE);
  /** Another number when rows came or went, so that the grid needs other lines. */
  const [version, setVersion] = useState(0);
  /** A cell has its editor open. */
  const [typing, setTyping] = useState(false);
  /** The new row that the keyboard goes to. */
  const [fresh, setFresh] = useState<string | null>(null);
  /** The row that the user is on. */
  const [chosen, choose] = useState<string | null>(null);
  /** The question before saving. It stays for the text while its window closes. */
  const [asked, setAsked] = useState<Question & { open: boolean } | null>(null);
  /** The question was answered with yes. Sent once its window is gone, because a refusal takes the keyboard to a cell. */
  const agreed = useRef(false);
  /** The same as `drafts`, for what runs before the next drawing. */
  const kept = useRef(drafts);
  const count = useRef(0);
  const cells = useRef<Cells | null>(null);
  const bind = useCallback((grid: Cells) => { cells.current = grid; return () => { cells.current = null; }; }, []);

  /** `settled` says which refusals are no longer true. */
  function keep(next: Draft<T>[], settled: (key: string, field: string) => boolean) {
    kept.current = next;
    setDrafts(next);
    setState((now) => {
      const left = Object.fromEntries(Object.entries(now.refused).flatMap(([key, fields]) => {
        const still = next.some((draft) => draft.key === key) ? fields.filter(({ field }) => !settled(key, field)) : [];
        return still.length ? [[key, still]] : [];
      }));
      return { ...now, refused: left, error: Object.keys(left).length ? now.error : null };
    });
  }
  /** Takes rows away, so the grid shows them as the backend has them. */
  function drop(which: (draft: Draft<T>) => boolean) {
    if (sending) return;
    keep(kept.current.filter((draft) => !which(draft)), () => false);
    setVersion((now) => now + 1);
  }
  function change(rows: Changed<T>[]) {
    let next = kept.current;
    const fields = new Map<string, string[]>();
    for (const { line, row, same, fields: touched } of rows) {
      const key = rowKey(line.row);
      const old = next.find((draft) => draft.key === key);
      if (old?.deleted) continue;
      fields.set(key, touched);
      if (same && !line.isNew) next = next.filter((draft) => draft !== old);
      else next = old ? next.map((draft) => (draft === old ? { key, line, row } : draft)) : [...next, { key, line, row }];
    }
    keep(next, (key, field) => fields.get(key)?.includes(field) === true);
  }
  /** A new row is only taken back. Any other waits to be deleted, and what was typed in it is given up. */
  function remove(row: T) {
    if (sending) return;
    cells.current?.close();
    const key = rowKey(row);
    const old = kept.current.find((draft) => draft.key === key);
    if (old?.line.isNew) return drop((draft) => draft === old);
    const as = old?.line.row ?? row;
    keep([...kept.current.filter((draft) => draft !== old), { key, line: { row: as, typed: {} }, row: as, deleted: true }], (one) => one === key);
    setVersion((now) => now + 1);
  }
  function add(make: (n: number) => T) {
    if (sending) return;
    cells.current?.close();
    const row = make(++count.current);
    const key = rowKey(row);
    keep([{ key, line: { row, typed: {}, isNew: true }, row }, ...kept.current], () => false);
    setVersion((now) => now + 1);
    setFresh(key);
  }
  async function commit(answered = false) {
    if (sending) return;
    cells.current?.close();
    if (!kept.current.length) return;
    const wrong = cells.current?.check() ?? {};
    if (Object.keys(wrong).length) {
      setState({ ...IDLE, refused: wrong });
      return cells.current?.show(wrong);
    }
    const added = kept.current.filter(({ line }) => line.isNew);
    const deleted = kept.current.filter((draft) => draft.deleted);
    const changed = kept.current.filter((draft) => !draft.line.isNew && !draft.deleted);
    const changes = { added: added.map(({ row }) => row), changed: changed.map(({ row }) => row), before: changed.map(({ line }) => line.row), deleted: deleted.map(({ row }) => row) };
    const others = added.length + changed.length;
    if (!answered) {
      const own = typeof question === 'function' ? question(changes) : question;
      const asks: SaveQuestion | undefined = !deleted.length ? own : {
        title: t('deleteRowsTitle', { count: deleted.length }), action: t('save'), danger: true,
        text: [t('deleteRowsText', { names: changes.deleted.map(name).join(', ') }), deleteText, (typeof own === 'string' ? own : own?.text) ?? (others > 0 && t('saveOthersText', { count: others }))].filter(Boolean).join(' '),
      };
      return setAsked({ ...complete(asks, others), open: true });
    }
    setState({ ...IDLE, sending: true });
    try {
      await submit(changes);
      kept.current = [];
      setDrafts([]);
      setVersion((now) => now + 1);
      setState(IDLE);
      // Not above the table, which would move down and up again. Loaded when it is needed, as the shell does.
      const count = others + deleted.length;
      void import('@/common/ui/sonner').then(({ toast }) => toast.success(t('changesSaved', { count })));
    } catch (failure) {
      const refused = refusalsOf(failure, { added, changed, deleted });
      setState({ ...IDLE, error: failure, refused });
      cells.current?.show(refused);
    }
  }
  /** The lines of the page. Changed rows that are not on it stand first, so nothing unsaved is ever out of sight. */
  function linesOf(rows: T[]): TableLine<T>[] {
    const waiting = new Map(drafts.map((draft) => [draft.key, draft.line]));
    const here = new Set(rows.map(rowKey));
    return [...drafts.filter(({ key }) => !here.has(key)).map(({ line }) => line), ...rows.map((row) => waiting.get(rowKey(row)) ?? { row, typed: {} })];
  }
  return {
    count: drafts.length, chosen, choose, sending, typing, error, version, fresh, rowKey, linesOf, change, bind, setTyping,
    /** An empty row, chosen by the keyboard. Undefined where "New" does something else. */
    add: blank && (() => add(blank)),
    /** The same for a table whose new rows differ, such as by their place. */
    addRow: add,
    /** What waits, by the key of its row. `row` is as it was read, or as it was added. For a list that decides itself which rows it shows. */
    waiting: drafts.map(({ key, line }) => ({ key, row: line.row, isNew: line.isNew === true })),
    arrived: () => setFresh(null),
    stateOf: (key: string) => { const draft = drafts.find((one) => one.key === key); return draft && (draft.line.isNew ? 'added' as const : draft.deleted ? 'deleted' as const : 'changed' as const); },
    /** Undefined where nothing can be deleted. */
    canDelete, remove,
    /** Puts a value into a cell from outside of the grid, by the key of its row. */
    write: (key: string, column: string, value: string) => { if (!sending) cells.current?.write(key, column, value); },
    refusals: drafts.flatMap(({ key, row }) => (refused[key] ? [{ key, name: name(row), fields: refused[key] }] : [])),
    commit: () => void commit(),
    asked, answer: (yes: boolean) => { setAsked((now) => now && { ...now, open: false }); agreed.current = yes; },
    answered: () => { if (agreed.current) { agreed.current = false; void commit(true); } },
    discard: () => drop(() => true),
    undo: (key: string) => drop((draft) => draft.key === key),
    /** Gives up the rows that somebody else changed first. The others stay. */
    dropStale: () => drop(({ key }) => refused[key]?.some(({ code }) => code === 'staleVersion') === true),
  };
}
export type TableEditing<T> = ReturnType<typeof useTableEditing<T>>;

/** The newest value, for what the grid calls later. */
export function useLatest<V>(value: V) {
  const latest = useRef(value);
  useEffect(() => { latest.current = value; });
  return latest;
}
