'use client';
import { type RefObject, useRef } from 'react';
import type { CargoDataGrid, GridApi } from '@/common/grid/CargoDataGrid';
import { type Cells, type Line, type LineColumn, textOf } from './lines';

/**
 * What else changes in a line when `typed` of it were typed, pasted or filled. `lines` are all of the table, and `line` is one of them: those below it are still as they were.
 * `was` is the line before that. Not asked on undo and redo.
 */
export type FillIn = (line: Line, typed: string[], lines: Line[], was: Line) => Cells;

type GridProps = Parameters<typeof CargoDataGrid<Line>>[0];
type Area = { startRow: number; endRow: number; startCol: number; endCol: number };

/**
 * Lets the screen fill in cells, and empties what the backend worked out of a line that changes. gridnova asks before it writes, and what is added to the changes then is written with
 * them: one step of undo takes all of it back.
 */
export function useFilling(grid: RefObject<GridApi<Line> | null>, { columns, shown, ticks, fillIn }: { columns: LineColumn[]; shown: LineColumn[]; ticks?: true; fillIn?: FillIn }) {
  /** What the last paste or fill covered. A cell that gets what it had already is no change to gridnova, but it was pasted. */
  const covered = useRef<{ ids: number[]; fields: string[] }>({ ids: [], fields: [] });
  // The ticks are the first column of the table, and none of ours.
  const before = ticks ? 1 : 0;
  const cover = ({ startRow, endRow, startCol, endCol }: Area) => {
    covered.current = {
      ids: grid.current?.getDisplayedRows().slice(startRow, endRow + 1).map(({ id }) => id) ?? [],
      fields: shown.slice(Math.max(startCol - before, 0), endCol - before + 1).map(({ field }) => field),
    };
  };
  const coverPaste = (range: Area, data: string[][]) => {
    // One value goes into every cell that is chosen. More of them start at the first cell that can take one.
    if (data.length === 1 && data[0]!.length === 1) return cover(range);
    const startCol = Math.max(range.startCol, before);
    cover({ startRow: range.startRow, endRow: range.startRow + data.length - 1, startCol, endCol: startCol + Math.max(...data.map((cells) => cells.length)) - 1 });
  };
  const fill: GridProps['onBeforeCellValueChange'] = ({ changes, source }) => {
    const worked = columns.filter((column) => column.worked);
    if (!grid.current || (!fillIn && !worked.length)) return;
    const typed = new Map<Line, Cells>();
    for (const { node, colId, newValue } of changes) typed.set(node.data, { ...typed.get(node.data), [colId]: textOf(newValue) });
    const rows = grid.current.getRowData();
    const lines = [...rows];
    const nodes = new Map(changes.map(({ node }) => [node.data, node]));
    // From the top, so that each line knows what was filled in above it, and does not count what is about to go from the lines below.
    for (const [at, row] of rows.entries()) {
      const node = nodes.get(row);
      if (!node) continue;
      const own = Object.keys(typed.get(row)!);
      const all = (source === 'paste' || source === 'fill') && covered.current.ids.includes(row.id) ? [...new Set([...own, ...covered.current.fields])] : own;
      const line: Line = { ...row, ...typed.get(row) };
      lines[at] = line;
      const filled = Object.entries(fillIn?.(line, all, lines, row) ?? {}).filter(([field]) => !all.includes(field));
      const cells: Cells = { ...Object.fromEntries(filled), ...Object.fromEntries(worked.map(({ field }) => [field, ''])) };
      lines[at] = { ...line, ...cells };
      for (const [field, value] of Object.entries(cells)) changes.push({ node, colId: field, oldValue: row[field], newValue: value });
    }
  };
  return { cover, coverPaste, fill };
}
