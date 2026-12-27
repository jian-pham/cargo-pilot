'use client';
import { type KeyboardEvent, type MouseEvent, type ReactNode, useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { pressed, useKeys } from '@/common/shortcuts/registry';
import type { ColumnDef, GridApi } from './CargoDataGrid';
import { type ColumnEdit, type EditLook, severalOf, severalText } from './columnEdit';
import { type Changed, type TableEditing, type TableLine, useLatest } from './tableEditing';

type Column<T> = { key: string; edit?: ColumnEdit<T> };
type Options<T> = {
  table: TableEditing<T> | undefined;
  columns: Column<T>[];
  rows: T[];
  /** The list has arrived, and the grid has these rows: during a press it keeps the old ones. Other rows and columns take the focus from a cell. */
  ready: boolean;
  grid: GridApi<TableLine<T>> | null;
};
/** The record with what was typed in its cells. */
const typedRow = <T,>(columns: Column<T>[], line: TableLine<T>) => columns.reduce((row, { key, edit }) => (edit && key in line.typed ? edit.put(row, line.typed[key]!) : row), line.row);
/** The errors of a row as the grid takes them. A field without a column, such as the version, is about the whole row. */
const marksOf = <T,>(columns: Column<T>[], rowId: string, fields: { field: string; message: string }[]) => (
  fields.map(({ field, message }) => ({ rowId, colId: columns.find(({ key, edit }) => (edit?.field ?? key) === field)?.key, message })));
type Change<T> = { changes: { node: { data: TableLine<T> }; colId: string }[] };

/** A refusal also loads the list again. When those rows come after the marks, the grid has forgotten them. */
function useMarks<T>(grid: GridApi<TableLine<T>> | null, lines: TableLine<T>[], table: TableEditing<T> | undefined, columns: Column<T>[]) {
  const now = useLatest({ table, columns });
  useEffect(() => {
    const { table, columns } = now.current;
    const marks = table ? table.refusals.flatMap(({ key, fields }) => marksOf(columns, key, fields)) : [];
    if (marks.length) grid?.showErrors(marks, { focus: false });
  }, [grid, lines, now]);
}

/** Joins the cells of gridnova with a `TableEditing`: its editors, its paste, fill and undo all end in `table.change`. */
export function useTableCells<T>({ table, columns, rows, ready, grid }: Options<T>) {
  const fieldErrors = useTranslations('fieldErrors');
  const [shown, setShown] = useState<{ rows: T[]; version: number | undefined; lines: TableLine<T>[] }>({ rows: [], version: undefined, lines: [] });
  // Other rows would close the open cell, so those of a new answer wait until it is closed.
  if (table && (shown.version !== table.version || (shown.rows !== rows && !table.typing))) setShown({ rows, version: table.version, lines: table.linesOf(rows) });
  const latest = useLatest({ table, columns, fieldErrors, lines: shown.lines });

  const editOf = useCallback((key: string) => latest.current.columns.find((column) => column.key === key)!.edit!, [latest]);
  const canEdit = useCallback((line: TableLine<T>, key: string) => {
    const { table, columns } = latest.current;
    const edit = columns.find((column) => column.key === key)?.edit;
    return edit !== undefined && !table?.sending && table?.stateOf(table.rowKey(line.row)) !== 'deleted' && (edit.when?.(line.row, line.isNew === true) ?? true);
  }, [latest]);

  const bind = table?.bind;
  const rowKey = table?.rowKey;
  useEffect(() => {
    if (!grid || !bind || !rowKey) return;
    return bind({
      close: () => { grid.stopEditing(); },
      write: (key, column, value) => { grid.setValue(key, column, value); },
      check: () => {
        // Not `grid.validate`: that marks every row, also cells that this row does not have, such as the area of an area.
        const wrong: Record<string, { field: string; code: string; message: string }[]> = {};
        for (const line of latest.current.lines) {
          const rowId = rowKey(line.row);
          if (!latest.current.table?.stateOf(rowId)) continue;
          for (const [colId, message] of Object.entries(grid.validateRow(line))) {
            if (canEdit(line, colId)) (wrong[rowId] ??= []).push({ field: editOf(colId).field ?? colId, code: 'invalid', message });
          }
        }
        return wrong;
      },
      show: (refused) => {
        const errors = Object.entries(refused).flatMap(([rowId, fields]) => marksOf(latest.current.columns, rowId, fields));
        // Both shake the table. Without a cell to go to, as when the backend does not answer, that is all.
        if (errors.length) grid.showErrors(errors);
        else grid.shake();
      },
    });
  }, [grid, bind, rowKey, canEdit, editOf, latest]);

  // The keyboard goes to the first cell of a new row, as soon as the grid has the row and the list is there. The cell is chosen, not opened: typing opens it.
  const fresh = table?.fresh ?? null;
  const { lines } = shown;
  useMarks(grid, lines, table, columns);
  useEffect(() => {
    if (fresh === null || !ready || !grid || !rowKey) return;
    const at = lines.findIndex((line) => rowKey(line.row) === fresh);
    const first = grid.getState(['columns']).columns?.filter(({ hidden }) => !hidden).findIndex(({ colId }) => at >= 0 && canEdit(lines[at]!, colId)) ?? -1;
    if (at < 0 || first < 0) return;
    grid.setFocusedCell(at, first);
    latest.current.table?.arrived();
  }, [fresh, ready, grid, lines, rowKey, canEdit, latest]);

  /** What makes a column of the grid one whose cells can be edited. A wrong value is written and marked, and said when the table is saved. */
  const editorOf = useCallback((key: string, { kind, required, most, upperCase, names }: EditLook): Partial<ColumnDef<TableLine<T>>> => (kind === 'toggle' ? {
    // Without an editor: the grid turns the value over by itself.
    type: 'boolean',
    editable: ({ row: line }) => canEdit(line, key),
    valueGetter: ({ row, typed }) => (typed[key] ?? editOf(key).value(row)) === 'true',
    valueSetter: (line, to) => { line.typed[key] = String(to === true); },
  } : kind === 'multiselect' ? {
    editor: 'multiselect', required,
    editable: ({ row: line }) => canEdit(line, key),
    options: ({ row }: TableLine<T>) => editOf(key).options!(row),
    valueGetter: ({ row, typed }) => { const chosen = severalOf(typed[key] ?? editOf(key).value(row)); return chosen.length ? chosen : null; },
    // Pasted text has the names, as they were copied.
    valueSetter: (line, to) => {
      const values = Array.isArray(to) ? to.map(String) : severalOf(String(to ?? '')).map((name) => name.trim()).filter(Boolean);
      const options = editOf(key).options!(line.row);
      line.typed[key] = severalText([...new Set(values.map((name) => options.find(({ value, label }) => value === name || label === name)?.value ?? name))]);
    },
    validator: (to, { row }) => {
      const options = editOf(key).options!(row);
      return Array.isArray(to) && to.some((one) => !options.some(({ value }) => value === one)) ? latest.current.fieldErrors('invalid') : undefined;
    },
  } : {
    // Beside texts, so not at the other side as the grid has numbers.
    ...(kind === 'number' && { type: 'number', align: 'left', numberInput: { decimals: 0, min: 0 } }),
    editor: kind, required, rules: most ? [{ type: 'maxLength', value: most }] : undefined,
    editable: ({ row: line }) => canEdit(line, key),
    valueGetter: ({ row, typed }) => typed[key] ?? editOf(key).value(row),
    valueSetter: (line, to) => { line.typed[key] = to == null ? '' : String(to); },
    validator: (to, line) => {
      const wrong = to == null || to === '' ? undefined : editOf(key).check?.(String(to), line.row) as 'invalid' | undefined;
      return wrong && latest.current.fieldErrors(wrong);
    },
    ...((kind === 'text' || kind === 'suggest') && { parser: (text: string) => (upperCase ? text.trim().toUpperCase() : text.trim()) }),
    ...(names !== undefined && { languageLabel: names }),
    ...(kind === 'suggest' && { options: () => editOf(key).suggestions!.map((text) => ({ value: text, label: text })) }),
    ...(kind === 'dialog' && { open: (line: TableLine<T>) => editOf(key).open!(typedRow(latest.current.columns, line)) }),
    ...((kind === 'select' || kind === 'names') && { options: (line: TableLine<T>) => editOf(key).options!(line.row) }),
    ...(kind === 'treeselect' && { treeSelect: { leafOnly: true, tree: (line: TableLine<T>) => editOf(key).tree!(line.row).map(({ options, ...branch }) => ({ ...branch, children: options })) } }),
  }), [canEdit, editOf, latest]);

  /** Once for each edit, paste, fill, clearing or undo. */
  const onCellValuesChanged = useCallback(({ changes }: Change<T>) => {
    const { table, columns } = latest.current;
    const touched = new Map<TableLine<T>, string[]>();
    for (const { node, colId } of changes) touched.set(node.data, [...touched.get(node.data) ?? [], colId]);
    table?.change([...touched].map(([line, keys]): Changed<T> => {
      const typed = columns.filter(({ key, edit }) => edit && key in line.typed);
      return {
        line, fields: keys.map((key) => editOf(key).field ?? key),
        same: typed.every(({ key, edit }) => line.typed[key] === edit!.value(line.row)),
        row: typedRow(columns, line),
      };
    }));
  }, [editOf, latest]);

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
