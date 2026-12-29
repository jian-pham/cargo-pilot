'use client';
import { useCallback, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { type Changed, changesOf, type Draft, linesWith, type Refused, refusalsLeft, refusalsOf, sortedDrafts, stateOfDraft, type TableChanges, withChanged } from './editing/tableDrafts';
import { type QuestionOptions, useTableQuestion } from './editing/useTableQuestion';

export type { TableChanges, TableLine } from './editing/tableDrafts';

/** The grid, as far as saving needs it. */
type Cells = {
  /** Writes what stands in the open cell. */
  close: () => void;
  /** What the rules of the columns say about each row that waits. */
  check: () => Refused;
  /** Shakes the table, goes to the first cell that was refused and says why there. */
  show: (refused: Refused) => void;
};

type Options<T> = QuestionOptions<T> & {
  /** Must be the same function at every drawing. A row from `asNew` needs a key of its own too. */
  rowKey: (row: T) => string;
  /** An empty record that `rowKey` can tell from the others by its number. Leave it out where "New" does something else. */
  blank?: (n: number) => T;
  /** Saves everything or nothing, and resolves when the list has the new values. A refusal names its rows: `added[0].code`, `changed[3].name`. */
  submit: (changes: TableChanges<T>) => Promise<unknown>;
  /** For a table whose records can be deleted: whether this one can. It waits for Save like any other change. */
  canDelete?: (row: T) => boolean;
};
const IDLE = { sending: false, error: null as unknown, refused: {} as Refused };

/**
 * The cells of a `CargoListGrid` are edited like those of a spreadsheet. Changes wait in the table and are saved together (ADR 0030). The way
 * of every table that shows all fields. Give the result to the list as `table`, and to `TableButtons`.
 */
export function useTableEditing<T>({ rowKey, name, blank, submit, question, canDelete, deleteText }: Options<T>) {
  const t = useTranslations('common');
  const { asked, ask, answer, takeAnswer } = useTableQuestion({ name, question, deleteText });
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
      const left = refusalsLeft(now.refused, next, settled);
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
    const { next, fields } = withChanged(kept.current, rows, rowKey);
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
  /** Asks first, unless that was `answered`, and does neither while a cell breaks a rule of its column. */
  async function commit(answered = false) {
    if (sending) return;
    cells.current?.close();
    if (!kept.current.length) return;
    const wrong = cells.current?.check() ?? {};
    if (Object.keys(wrong).length) {
      setState({ ...IDLE, refused: wrong });
      return cells.current?.show(wrong);
    }
    if (!answered) return ask(changesOf(sortedDrafts(kept.current)));
    await send();
  }
  async function send() {
    const sent = sortedDrafts(kept.current);
    const count = kept.current.length;
    setState({ ...IDLE, sending: true });
    try {
      await submit(changesOf(sent));
      kept.current = [];
      setDrafts([]);
      setVersion((now) => now + 1);
      setState(IDLE);
      // Not above the table, which would move down and up again. Loaded when it is needed, as the shell does.
      void import('@/common/ui/sonner').then(({ toast }) => toast.success(t('changesSaved', { count })));
    } catch (failure) {
      const refused = refusalsOf(failure, sent);
      setState({ ...IDLE, error: failure, refused });
      cells.current?.show(refused);
    }
  }
  return {
    count: drafts.length, chosen, choose, sending, typing, error, version, fresh, rowKey, change, bind, setTyping,
    linesOf: (rows: T[]) => linesWith(drafts, rows, rowKey),
    /** An empty row, chosen by the keyboard. Undefined where "New" does something else. */
    add: blank && (() => add(blank)),
    /** The same for a table whose new rows differ, such as by their place. */
    addRow: add,
    /** What waits, by the key of its row. `row` is as it was read, or as it was added. For a list that decides itself which rows it shows. */
    waiting: drafts.map(({ key, line }) => ({ key, row: line.row, isNew: line.isNew === true })),
    arrived: () => setFresh(null),
    stateOf: (key: string) => { const draft = drafts.find((one) => one.key === key); return draft && stateOfDraft(draft); },
    /** Undefined where nothing can be deleted. */
    canDelete, remove,
    refusals: drafts.flatMap(({ key, row }) => (refused[key] ? [{ key, name: name(row), fields: refused[key] }] : [])),
    commit: () => void commit(),
    asked, answer,
    answered: () => { if (takeAnswer()) void commit(true); },
    discard: () => drop(() => true),
    undo: (key: string) => drop((draft) => draft.key === key),
    /** Gives up the rows that somebody else changed first. The others stay. */
    dropStale: () => drop(({ key }) => refused[key]?.some(({ code }) => code === 'staleVersion') === true),
  };
}
export type TableEditing<T> = ReturnType<typeof useTableEditing<T>>;
