'use client';
import { type RefObject, useState } from 'react';
import { useFieldContext } from '@/common/form/context';
import type { GridApi } from '@/common/grid/CargoDataGrid';
import { type EditedLine, emptyLine } from './lines';

/** The field with the lines of a bill, kept the same as the table in which they are typed. */
export function useEditedLines(grid: RefObject<GridApi<EditedLine> | null>) {
  const field = useFieldContext<EditedLine[]>();
  const lines = field.state.value;
  // The table writes into its rows, so it gets copies.
  const [rows] = useState(() => lines.map((line) => ({ ...line })));
  /** Also after each undo and redo, which can take a whole line away or bring it back. */
  const tell = () => {
    // While the table is still loading it has no rows to tell of, and the field would lose its lines.
    if (!grid.current) return;
    const now = grid.current.getRowData().map(({ id, stored, description, amount, vatPercent }) => (
      { id, stored, description: String(description ?? ''), amount: String(amount ?? ''), vatPercent: String(vatPercent ?? '') }));
    if (JSON.stringify(now) !== JSON.stringify(field.state.value)) field.handleChange(now);
  };
  const add = (count: number, focus: boolean) => {
    if (count <= 0) return;
    grid.current?.addRows(Array.from({ length: count }, emptyLine), { index: -1, focus: false });
    // The button had the keyboard. Now typing starts the new line.
    if (focus) grid.current?.setFocusedCell(grid.current.getDisplayedRowCount() - 1, 'description');
    tell();
  };
  const remove = () => {
    const at = grid.current?.getFocusedCell()?.rowIndex;
    const line = at === undefined ? undefined : grid.current?.getDisplayedRows()[at];
    if (!line) return;
    grid.current?.deleteRows([line]);
    // Otherwise a line that was saved before stays, struck through.
    grid.current?.commitChanges();
    tell();
  };
  return { rows, lines, /** By the checks of the form itself. */ invalid: field.state.meta.errors.length > 0, tell, add, remove };
}
