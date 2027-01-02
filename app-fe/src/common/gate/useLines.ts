'use client';
import { useTranslations } from 'next-intl';
import { type RefObject, useContext, useEffect, useMemo, useState } from 'react';
import { RefusalContext, useFieldContext } from '@/common/form/context';
import type { GridApi } from '@/common/grid/CargoDataGrid';
import { causesOf, type Cells, emptyLine, type Line, type LineChoices, type LineColumn, MOST_LINES, refusedLines, textOf, wrongLines } from './lines';

type Grid = RefObject<GridApi<Line> | null>;

/** The field with the lines of one table, kept the same as the table in which they are typed. `start`: what a new line has, by the ones above it. */
export function useLines(grid: Grid, columns: LineColumn[], start?: (lines: Line[]) => Cells) {
  const field = useFieldContext<Line[]>();
  const lines = field.state.value;
  // The table writes into its rows, so it gets copies.
  const [rows] = useState(() => lines.map((line) => ({ ...line })));
  const linesNow = () => (grid.current?.getRowData() ?? []).map((line): Line => ({ ...Object.fromEntries(columns.map(({ field: name }) => [name, textOf(line[name])])), id: line.id }));
  /** Also after each undo and redo, which can take a whole line away or bring it back. */
  const tell = () => {
    // It may not be loaded yet, which does not mean that there are no lines.
    if (!grid.current) return;
    const now = linesNow();
    if (JSON.stringify(now) !== JSON.stringify(field.state.value)) field.handleChange(now);
  };
  /** Adds lines that are made already, below the others. */
  const put = (cells: Cells[]) => {
    grid.current?.addRows(cells.map((own) => ({ ...emptyLine(columns), ...own })), { index: -1, focus: false });
    tell();
  };
  const add = (count: number, focus: boolean) => {
    if (count <= 0) return;
    const all = linesNow();
    for (let more = count; more > 0; more--) all.push({ ...emptyLine(columns), ...start?.(all) });
    grid.current?.addRows(all.slice(-count), { index: -1, focus: false });
    // The button had the keyboard. Now typing starts the new line.
    if (focus) grid.current?.setFocusedCell(grid.current.getDisplayedRowCount() - 1, columns[0]!.field);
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
  return { rows, lines, /** By the checks of the form itself. */ invalid: field.state.meta.errors.length > 0, tell, add, put, remove, linesNow };
}

/** Which cells are wrong, also marked in the table. `columns`: those of `all` that are shown. `own`: found by the form itself, before anything was sent. */
export function useWrongLines(grid: Grid, { name, all, columns, choices, lines, own }: { name: string; all: LineColumn[]; columns: LineColumn[]; choices?: LineChoices; lines: Line[]; own: boolean }) {
  const t = useTranslations('gate');
  const fieldErrors = useTranslations('fieldErrors');
  const refusal = useContext(RefusalContext);
  // The backend counts the lines as they were sent. What was removed or corrected since, in the cell or in one that it depends on, is not wrong any more.
  const [sent, setSent] = useState({ refusal, lines });
  if (sent.refusal !== refusal) setSent({ refusal, lines });
  const wrong = useMemo(() => {
    if (own) return wrongLines(lines, columns, choices).map((one) => ({ ...one, id: lines[one.line]!.id, message: fieldErrors(one.code ?? 'invalid') }));
    return refusedLines(name, sent.refusal).flatMap(({ line, field, message = '' }) => {
      const was = sent.lines[line];
      const at = lines.findIndex(({ id }) => id === was?.id);
      const column = all.find((one) => one.field === field);
      const same = (cell: string) => lines[at]![cell] === was![cell];
      return was && at >= 0 && same(field) && (!column || causesOf(column, all).every(same)) ? [{ line: at, field, id: was.id, message }] : [];
    });
  }, [own, name, all, columns, choices, lines, sent, fieldErrors]);
  useEffect(() => {
    if (wrong.length) grid.current?.showErrors(wrong.map(({ id, field, message }) => ({ rowId: String(id), colId: field, message })), { focus: false });
  }, [wrong, grid]);
  return { wrong, count: own && lines.length > MOST_LINES ? t('tooMany', { most: MOST_LINES }) : null };
}
