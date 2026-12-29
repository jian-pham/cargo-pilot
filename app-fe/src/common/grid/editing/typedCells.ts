import type { ColumnEdit } from '../columnEdit';
import type { Changed, TableLine } from './tableDrafts';

export type EditedColumn<T> = { key: string; edit?: ColumnEdit<T> };
/** What the grid says was changed. */
export type CellChange<T> = { node: { data: TableLine<T> }; colId: string };

/** What the backend calls the field of a column. */
export const fieldOf = <T,>({ key, edit }: EditedColumn<T>) => edit?.field ?? key;

/** The record with what was typed in its cells. */
export const typedRow = <T,>(columns: EditedColumn<T>[], line: TableLine<T>) =>
  columns.reduce((row, { key, edit }) => (edit && key in line.typed ? edit.put(row, line.typed[key]!) : row), line.row);

/** The errors of a row as the grid takes them. A field without a column, such as the version, is about the whole row. */
export const marksOf = <T,>(columns: EditedColumn<T>[], rowId: string, fields: { field: string; message: string }[]) =>
  fields.map(({ field, message }) => ({ rowId, colId: columns.find((column) => fieldOf(column) === field)?.key, message }));

/** The rows that these changes are about, each once with all of its changed fields. */
export function changedRows<T>(columns: EditedColumn<T>[], changes: CellChange<T>[]): Changed<T>[] {
  const touched = new Map<TableLine<T>, string[]>();
  for (const { node, colId } of changes) touched.set(node.data, [...touched.get(node.data) ?? [], colId]);
  return [...touched].map(([line, keys]) => {
    const typed = columns.filter(({ key, edit }) => edit && key in line.typed);
    return {
      line, fields: keys.map((key) => fieldOf(columns.find((column) => column.key === key)!)),
      same: typed.every(({ key, edit }) => line.typed[key] === edit!.value(line.row)),
      row: typedRow(columns, line),
    };
  });
}
