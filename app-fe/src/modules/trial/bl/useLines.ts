'use client';
import { useTranslations } from 'next-intl';
import { type RefObject, useContext, useEffect, useMemo, useState } from 'react';
import { RefusalContext, useFieldContext } from '@/common/form/context';
import type { GridApi } from '@/common/grid/CargoDataGrid';
import { emptyLine, type Line, type LineColumn, type LineTableName, MOST_LINES, refusedLines, textOf, wrongLines } from './lines';

type Grid = RefObject<GridApi<Line> | null>;

/** The field with the lines of one table, kept the same as the table in which they are typed. */
export function useLines(grid: Grid, columns: LineColumn[]) {
  const field = useFieldContext<Line[]>();
  const lines = field.state.value;
  // The table writes into its rows, so it gets copies.
  const [rows] = useState(() => lines.map((line) => ({ ...line })));
  /** Also after each undo and redo, which can take a whole line away or bring it back. */
  const tell = () => {
    // It may not be loaded yet, which does not mean that there are no lines.
    if (!grid.current) return;
    const now = grid.current.getRowData().map((line): Line => ({ ...Object.fromEntries(columns.map(({ field: name }) => [name, textOf(line[name])])), id: line.id }));
    if (JSON.stringify(now) !== JSON.stringify(field.state.value)) field.handleChange(now);
  };
  const add = (count: number, focus: boolean) => {
    if (count <= 0) return;
    grid.current?.addRows(Array.from({ length: count }, () => emptyLine(columns)), { index: -1, focus: false });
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
  return { rows, lines, /** By the checks of the form itself. */ invalid: field.state.meta.errors.length > 0, tell, add, remove };
}

/** Which cells are wrong, also marked in the table. `own`: found by the form itself, before anything was sent. */
export function useWrongLines(grid: Grid, name: LineTableName, columns: LineColumn[], lines: Line[], own: boolean) {
  const t = useTranslations('demoBl');
  const fieldErrors = useTranslations('fieldErrors');
  const refusal = useContext(RefusalContext);
  // The backend counts the lines as they were sent. What was removed or corrected since is not wrong any more.
  const [sent, setSent] = useState({ refusal, lines });
  if (sent.refusal !== refusal) setSent({ refusal, lines });
  const wrong = useMemo(() => {
    if (own) return wrongLines(lines, columns).map((one) => ({ ...one, id: lines[one.line]!.id, message: fieldErrors(one.code ?? 'invalid') }));
    return refusedLines(name, sent.refusal).flatMap(({ line, field, message = '' }) => {
      const was = sent.lines[line];
      const at = lines.findIndex(({ id }) => id === was?.id);
      return was && at >= 0 && lines[at]![field] === was[field] ? [{ line: at, field, id: was.id, message }] : [];
    });
  }, [own, name, columns, lines, sent, fieldErrors]);
  useEffect(() => {
    if (wrong.length) grid.current?.showErrors(wrong.map(({ id, field, message }) => ({ rowId: String(id), colId: field, message })), { focus: false });
  }, [wrong, grid]);
  return { wrong, count: own && lines.length > MOST_LINES ? t('tooMany', { most: MOST_LINES }) : null };
}
