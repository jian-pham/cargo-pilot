import type { CellMenuParams, MenuItem } from 'gridnova-react';
import { Trash2Icon, Undo2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type RefObject, useCallback } from 'react';
import type { GridApi } from '../CargoDataGrid';
import { menuItems, type RowAction, type RowActions } from '../rowActions';
import type { TableLine } from '../editing/tableDrafts';
import type { TableEditing } from '../tableEditing';
import { useLatest } from './useLatest';

type Options<T> = {
  gridRef: RefObject<GridApi<TableLine<T>> | null>;
  lines: TableLine<T>[];
  keyOf: (line: TableLine<T>) => string | number;
  actions: RowActions<T> | undefined;
  table: TableEditing<T> | undefined;
};

/** The menu of a right click on a row. Always the same function, or the grid would draw its rows anew. Only for a list with `actions`. */
export function useRowMenu<T>({ gridRef, lines, keyOf, actions, table }: Options<T>) {
  const t = useTranslations('common');

  /** A row that waits can be taken back alone. A new one has no record yet to view. One that is deleted by the next save can only be read. */
  const entriesOf = (line: TableLine<T>): RowAction[] => {
    const key = String(keyOf(line));
    const state = table?.stateOf(key);
    const own = state === 'added' ? [] : actions!.of(line.row);
    return [
      ...(state ? [{ key: 'undo', label: t(state === 'added' ? 'undoNew' : state === 'deleted' ? 'undoDelete' : 'undoRow'), icon: Undo2Icon, run: () => table!.undo(key) }] : []),
      ...(state === 'deleted' ? own.filter((entry) => entry.key === 'detail') : own),
      ...(state !== 'added' && state !== 'deleted' && table?.canDelete?.(line.row) ? [{ key: 'delete', label: t('delete'), icon: Trash2Icon, disabled: table.sending, run: () => table.remove(line.row) }] : []),
    ];
  };
  const latestRef = useLatest({ entriesOf, lines, keyOf, table });
  /** Ours, then those of gridnova, which has some only with options that no list uses yet. Its ways to move a row know nothing of the levels of a tree. */
  return useCallback(({ row: line, items }: CellMenuParams<TableLine<T>>): MenuItem[] => {
    const { entriesOf, lines, keyOf, table } = latestRef.current;
    const key = keyOf(line);
    // Within several selected cells the grid leaves the mark where it was.
    if (gridRef.current?.getFocusedCell()?.rowId !== String(key)) gridRef.current?.setFocusedCell(lines.findIndex((one) => keyOf(one) === key), 0);
    table?.choose(String(key));
    const own = menuItems(entriesOf(line), (chosen) => {
      const { entriesOf, lines, keyOf } = latestRef.current;
      const now = lines.find((one) => keyOf(one) === key);
      if (now) entriesOf(now).find((one) => one.key === chosen && !one.disabled)?.run();
    });
    const others = items.filter((item) => item === 'separator' || !item.id?.startsWith('moveRow'));
    return own.length && others.length ? [...own, 'separator', ...others] : [...own, ...others];
  }, [gridRef, latestRef]);
}
