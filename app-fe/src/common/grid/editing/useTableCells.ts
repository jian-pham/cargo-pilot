'use client';
import { type KeyboardEvent, type MouseEvent, type ReactNode, useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { pressed } from '@/common/shortcuts/keys';
import { useKeys } from '@/common/shortcuts/registry';
import type { GridApi } from '../CargoDataGrid';
import { cellEditor } from './cellEditors';
import type { EditLook } from '../columnEdit';
import type { Refused, TableLine } from './tableDrafts';
import type { TableEditing } from '../tableEditing';
import { type CellChange, changedRows, type EditedColumn, fieldOf, marksOf, typedRow } from './typedCells';
import { useLatest } from '../list/useLatest';

type Grid<T> = GridApi<TableLine<T>> | null;
type Options<T> = {
  table: TableEditing<T> | undefined;
  columns: EditedColumn<T>[];
  rows: T[];
  /** The list has arrived, and the grid has these rows: during a press it keeps the old ones. Other rows and columns take the focus from a cell. */
  ready: boolean;
  grid: Grid<T>;
};
type CanEdit<T> = (line: TableLine<T>, key: string) => boolean;

/** What the rules of the columns say about each row that waits. */
function wrongCells<T>(grid: GridApi<TableLine<T>>, lines: TableLine<T>[], table: TableEditing<T> | undefined, columns: EditedColumn<T>[], canEdit: CanEdit<T>): Refused {
  // Not `grid.validate`: that marks every row, also cells that this row does not have, such as the area of an area.
  const wrong: Refused = {};
  for (const line of lines) {
    const rowId = table?.rowKey(line.row);
    if (rowId === undefined || !table?.stateOf(rowId)) continue;
    for (const [colId, message] of Object.entries(grid.validateRow(line))) {
      if (canEdit(line, colId)) (wrong[rowId] ??= []).push({ field: fieldOf(columns.find(({ key }) => key === colId)!), code: 'invalid', message });
    }
  }
  return wrong;
}

function showRefused<T>(grid: GridApi<TableLine<T>>, columns: EditedColumn<T>[], refused: Refused) {
  const errors = Object.entries(refused).flatMap(([rowId, fields]) => marksOf(columns, rowId, fields));
  // Both shake the table. Without a cell to go to, as when the backend does not answer, that is all.
  if (errors.length) grid.showErrors(errors);
  else grid.shake();
}

/** A refusal also loads the list again. When those rows come after the marks, the grid has forgotten them. */
function useMarks<T>(grid: Grid<T>, lines: TableLine<T>[], table: TableEditing<T> | undefined, columns: EditedColumn<T>[]) {
  const now = useLatest({ table, columns });
  useEffect(() => {
    const { table, columns } = now.current;
    const marks = table ? table.refusals.flatMap(({ key, fields }) => marksOf(columns, key, fields)) : [];
    if (marks.length) grid?.showErrors(marks, { focus: false });
  }, [grid, lines, now]);
}

/** The keyboard goes to the first cell of a new row, as soon as the grid has the row and the list is there. The cell is chosen, not opened: typing opens it. */
function useFreshRow<T>({ grid, table, ready }: Options<T>, lines: TableLine<T>[], canEdit: CanEdit<T>) {
  const fresh = table?.fresh ?? null;
  const rowKey = table?.rowKey;
  const latest = useLatest(table);
  useEffect(() => {
    if (fresh === null || !ready || !grid || !rowKey) return;
    const at = lines.findIndex((line) => rowKey(line.row) === fresh);
    const first = grid.getState(['columns']).columns?.filter(({ hidden }) => !hidden).findIndex(({ colId }) => at >= 0 && canEdit(lines[at]!, colId)) ?? -1;
    if (at < 0 || first < 0) return;
    grid.setFocusedCell(at, first);
    latest.current?.arrived();
  }, [fresh, ready, grid, lines, rowKey, canEdit, latest]);
}

/** Joins the cells of gridnova with a `TableEditing`: its editors, its paste, fill and undo all end in `table.change`. */
export function useTableCells<T>(options: Options<T>) {
  const { table, columns, rows, grid } = options;
  const fieldErrors = useTranslations('fieldErrors');
  const [shown, setShown] = useState<{ rows: T[]; version: number | undefined; lines: TableLine<T>[] }>({ rows: [], version: undefined, lines: [] });
  // Other rows would close the open cell, so those of a new answer wait until it is closed.
  if (table && (shown.version !== table.version || (shown.rows !== rows && !table.typing))) setShown({ rows, version: table.version, lines: table.linesOf(rows) });
  const { lines } = shown;
  const latestRef = useLatest({ table, columns, fieldErrors, lines });

  const canEdit = useCallback((line: TableLine<T>, key: string) => {
    const { table, columns } = latestRef.current;
    const edit = columns.find((column) => column.key === key)?.edit;
    return edit !== undefined && !table?.sending && table?.stateOf(table.rowKey(line.row)) !== 'deleted' && (edit.when?.(line.row, line.isNew === true) ?? true);
  }, [latestRef]);

  const bind = table?.bind;
  useEffect(() => {
    if (!grid || !bind) return;
    return bind({
      close: () => { grid.stopEditing(); },
      check: () => wrongCells(grid, latestRef.current.lines, latestRef.current.table, latestRef.current.columns, canEdit),
      show: (refused) => showRefused(grid, latestRef.current.columns, refused),
    });
  }, [grid, bind, canEdit, latestRef]);
  useMarks(grid, lines, table, columns);
  useFreshRow(options, lines, canEdit);

  const editorOf = useCallback((key: string, look: EditLook) => cellEditor<T>(key, look, {
    canEdit,
    editOf: (key) => latestRef.current.columns.find((column) => column.key === key)!.edit!,
    errorText: (key) => latestRef.current.fieldErrors(key),
    typedRow: (line) => typedRow(latestRef.current.columns, line),
  }), [canEdit, latestRef]);

  /** Once for each edit, paste, fill, clearing or undo. */
  const onCellValuesChanged = useCallback(({ changes }: { changes: CellChange<T>[] }) => {
    const { table, columns } = latestRef.current;
    table?.change(changedRows(columns, changes));
  }, [latestRef]);

  /** What a cell shows once something was typed. */
  function shownTyped(key: string, line: TableLine<T>, cell: (row: T) => ReactNode): ReactNode | undefined {
    const typed = line.typed[key];
    const edit = columns.find((column) => column.key === key)?.edit;
    return typed === undefined || !edit ? undefined : cell(edit.put(line.row, typed));
  }
  const isEdited = (key: string, line: TableLine<T>) => key in line.typed && line.typed[key] !== columns.find((column) => column.key === key)?.edit?.value(line.row);
  /** For the element around the grid. The editors keep their keys from the page, so the shortcut that saves is caught on its way in. */
  const watch = {
    // In an editor the browser has its own menu, to paste.
    onContextMenuCapture: (e: MouseEvent) => { if ((e.target as Element).closest('input, textarea')) e.stopPropagation(); },
    onKeyDownCapture: (e: KeyboardEvent) => {
      if (pressed(e.nativeEvent) !== useKeys.getState()['form.save']) return;
      e.preventDefault();
      e.stopPropagation();
      table?.commit();
    },
  };
  return { lines, canEdit, editorOf, shownTyped, isEdited, watch, onCellValuesChanged };
}
