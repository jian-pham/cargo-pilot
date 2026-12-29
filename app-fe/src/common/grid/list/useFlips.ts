import { type KeyboardEvent, type RefObject, useEffect, useRef } from 'react';
import type { GridApi } from '../CargoDataGrid';
import type { RowActions } from '../rowActions';
import type { TableLine } from '../editing/tableDrafts';
import type { TableEditing } from '../tableEditing';

type Options<T> = {
  grid: RefObject<GridApi<TableLine<T>> | null>;
  lines: TableLine<T>[];
  /** The newest `keyOf` of the list. */
  latestKey: RefObject<(line: TableLine<T>) => string | number>;
  keyOf: (line: TableLine<T>) => string | number;
  actions: RowActions<T> | undefined;
  table: TableEditing<T> | undefined;
  canEdit: (line: TableLine<T>, column: string) => boolean;
};

/** Opening and closing the headings of a tree. A record is never opened by it. */
export function useFlips<T>({ grid, lines, latestKey, keyOf, actions, table, canEdit }: Options<T>) {
  // Other rows take the mark from the cell. After a heading was opened or closed it goes back there, so that Enter turns it over again.
  const flipped = useRef<{ key: string; column: string } | null>(null);
  useEffect(() => {
    if (!flipped.current || !grid.current) return;
    const { key, column } = flipped.current;
    flipped.current = null;
    const row = lines.findIndex((line) => String(latestKey.current(line)) === key);
    const at = grid.current.getState(['columns']).columns?.filter(({ hidden }) => !hidden).findIndex(({ colId }) => colId === column) ?? -1;
    if (row >= 0 && at >= 0) grid.current.setFocusedCell(row, at);
  }, [grid, lines, latestKey]);

  /** A double click, or Enter, on a heading of a tree: opens or closes what is below it. Whether it was a heading. */
  function flipRow(line: TableLine<T>, column: string) {
    // A cell that can be edited opens by itself.
    if (table && canEdit(line, column)) return false;
    if (table?.stateOf(String(keyOf(line))) === 'added') return false;
    const flip = actions?.flip?.(line.row);
    if (!flip) return false;
    flipped.current = { key: String(keyOf(line)), column };
    flip();
    return true;
  }
  function flipWithKey(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || (e.target as Element).closest('a, button, [role=switch], [role=menu]')) return;
    const cell = grid.current?.getFocusedCell();
    const line = cell && lines.find((one) => String(keyOf(one)) === cell.rowId);
    if (!line || !flipRow(line, cell.colId)) return;
    e.preventDefault();
    e.stopPropagation();
  }
  return { flipRow, flipWithKey };
}
