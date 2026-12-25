import { useMemo } from 'react';
import type { TableEditing } from '@/common/grid/tableEditing';
import { keyOf, type Row } from './tree';

type Options<R extends Row> = {
  table: TableEditing<R>;
  /** The rows of the tree, with those of `kept` in any case and `added` in their places. Must be the same function until something else than the table changes. */
  draw: (kept: ReadonlySet<string>, added: R[]) => R[];
};

/**
 * The rows of a tree whose cells are edited. A changed row stays in its place when its level is closed or a search leaves it out, instead
 * of standing on top as in a list, so nothing unsaved is out of sight. The rows stay the same while cells are only edited, so that the grid
 * keeps its undo. `now` finds a row as the tree has it.
 */
export function useTreeRows<R extends Row>({ table, draw }: Options<R>) {
  const { version, waiting } = table;
  // Other new rows come with another version only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const added = useMemo(() => waiting.filter(({ isNew }) => isNew).map(({ row }) => row), [version]);
  const all = useMemo(() => { const kept = new Set(added.map(({ node }) => keyOf(node))); return { kept, rows: draw(kept, added) }; }, [draw, added]);
  const seen = useMemo(() => new Set(all.rows.map(({ node }) => keyOf(node))), [all]);
  const unseen = waiting.map(({ row }) => keyOf(row.node)).filter((key) => !seen.has(key)).join(' ');
  const rows = useMemo(() => (unseen ? draw(new Set([...all.kept, ...unseen.split(' ')]), added) : all.rows), [all, unseen, draw, added]);
  const now = useMemo(() => new Map(rows.map((row) => [keyOf(row.node), row])), [rows]);
  return { rows, added, now: (row: Row) => now.get(keyOf(row.node)) };
}
