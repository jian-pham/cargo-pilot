'use client';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useOptColumns } from '@/common/logic/opts';
import { useTab } from '@/common/navigation/tab-context';
import { ColumnMenu } from '@/common/settings/ColumnMenu';
import { useColumnSettings } from '@/common/settings/hooks';
import { useSetup } from '@/common/settings/setup';
import { Button } from '@/common/ui/button';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { Notice } from '@/common/components/feedback/Notice';
import { Pager } from '@/common/components/record/Pager';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import { CargoDataGrid, type GridApi } from './CargoDataGrid';
import { ListCells, type Shared } from './list/ListCell';
import { shownArrangement } from './list/listColumns';
import type { ListProps } from './list/listTypes';
import { RowPosition } from './list/RowPosition';
import type { TableLine as Line } from './editing/tableDrafts';
import { TableNotices } from './list/TableNotices';
import { fieldOf } from './editing/typedCells';
import { useEndOfPress } from './list/useEndOfPress';
import { useFlips } from './list/useFlips';
import { useGridColumns } from './list/useGridColumns';
import { useLatest } from './list/useLatest';
import { ROW, useListHeight } from './list/useListHeight';
import { useRowMenu } from './list/useRowMenu';
import { useScrollToRow } from './list/useScrollToRow';
import { useTableCells } from './editing/useTableCells';

export type { ListColumn } from './list/listTypes';

const NONE: never[] = [];
const NO_MENU = () => [];
const keyOfColumn = ({ key }: { key: string }) => key;
const FREE = { sortable: false, filter: false } as const;
/** While nothing could be kept, or the company decides for all. */
const FIXED = { ...FREE, movable: false, resizable: false } as const;

/**
 * A list in the data grid like every other table (ADR 0012): rows, loading, failure, nothing found, the way to other pages, and,
 * with `table`, the cells that are edited. The backend searches and sorts, so the grid does not: it knows only the page that it shows.
 * While the company sets up the screen (`useSetup`) it is drawn also without rows, only to arrange its columns.
 */
export function CargoListGrid<T>({ columns: all, query, rowKey, empty, actions, table, fillHandle, onOpen, onMove, toRow, onPage, arrangeable }: ListProps<T>) {
  const columns = useOptColumns(all, keyOfColumn);
  const t = useTranslations('common');
  const failures = useTranslations('failures');
  const { data, error, isPlaceholderData, refetch } = query;
  const rows = data?.data ?? NONE;
  const setup = useSetup();
  const screen = useTab()?.screen ?? null;
  const { settings, ready, failed, arrange, forget } = useColumnSettings(arrangeable ? screen : null);
  const [drawnGrid, setDrawnGrid] = useState<GridApi<Line<T>> | null>(null);
  const loading = !(setup && error != null) && (!data || isPlaceholderData || !ready);

  /** The rows during a press. New ones would draw the pressed row anew, and a button that is gone when it is let go gets no click. */
  const [resting, setResting] = useState<Line<T>[] | null>(null);
  const cells = useTableCells({ table, columns, rows, ready: resting === null && (!loading || error != null), grid: drawnGrid });
  const keyOf = (line: Line<T>) => (table ? table.rowKey(line.row) : rowKey(line.row));
  const plain = useMemo(() => rows.map((row): Line<T> => ({ row, typed: {} })), [rows]);
  const present = table ? cells.lines : plain;
  const lines = resting ?? present;
  useEndOfPress(resting !== null, setResting);

  // One whose cells are edited stays also without a row, so that a new one appears in it.
  const drawsGrid = setup !== null || (!data || table !== undefined || present.length !== 0) && (data !== undefined || error == null);
  const { gridColumns, startWith } = useGridColumns({
    columns, arrangement: settings?.columns, ready, drawsGrid, moves: onMove !== undefined, canEdit: table !== undefined, editorOf: cells.editorOf,
  });

  const grid = useRef<GridApi<Line<T>>>(null);
  const hold = useCallback((api: GridApi<Line<T>> | null) => { grid.current = api; setDrawnGrid(api); }, []);
  // The grid draws all its rows anew when an option is another one. During a press that takes the button away before its click.
  const latestKey = useLatest(keyOf);
  const getRowId = useCallback((line: Line<T>) => latestKey.current(line), [latestKey]);
  const box = useRef<HTMLDivElement>(null);
  useScrollToRow(drawnGrid, box, toRow === undefined ? -1 : lines.findIndex((line) => keyOf(line) === toRow), toRow);
  const height = useListHeight(drawnGrid, grid, box);
  const { flipRow, flipWithKey } = useFlips({ grid, lines, latestKey, keyOf, actions, table, canEdit: cells.canEdit });
  const cellMenu = useRowMenu({ gridRef: grid, lines, keyOf, actions, table });

  const open = settings && !settings.columnsLocked ? settings : null;
  /** Keeps what the grid shows now. `sized` is a column that was made wider or narrower. */
  function keep(sized?: string) {
    const held = grid.current?.getState(['columns']).columns;
    if (open && held) arrange(shownArrangement(held, open.columns, sized));
  }

  const shared: Shared<T> = { columns, keyOf, drawn: height.drawn, isOpen: actions?.isOpen, chosen: setup?.chosen, shownTyped: cells.shownTyped,
    isEdited: (column, line) => table !== undefined && cells.isEdited(column, line),
    waits: (line) => table?.stateOf(String(keyOf(line))),
    refusal: (line, name) => {
      const column = columns.find(({ key }) => key === name);
      return table?.refusals.find(({ key }) => key === String(keyOf(line)))?.fields.find(({ field }) => field === (column ? fieldOf(column) : name))?.message;
    } };

  const hiddenColumns = new Set(settings?.columns.filter(({ hidden }) => hidden).map(({ name }) => name));
  const paged = !setup && onPage && data?.meta && data.meta.total > 0 ? data.meta : null;
  // Nothing on a row shows what a right click does, and the owner wants no button there.
  const hint = !setup && actions && <p className="text-xs text-muted-foreground @max-lg:hidden">{t(table ? 'tableHint' : 'menuHint')}</p>;
  return (
    <>
      {/* What is shown stays: the rows from before, or the columns that are being set up. Without either there is only the failure. */}
      {error != null && (data || setup
        ? <FailureNotice error={error} before={data && failures('notRefreshed')} action={<Button variant="outline" size="xs" data-testid="action-retry" onClick={() => refetch()}>{t('retry')}</Button>} />
        : <ReadFailure error={error} onRetry={refetch} />)}
      {failed && <Notice tone="error">{t(failed === 'load' ? 'columnsNotLoaded' : 'columnsNotSaved')}</Notice>}
      {table && <TableNotices table={table} headers={new Map(columns.map((column) => [fieldOf(column), column.header]))}
        marked={new Set(columns.filter(({ key }) => !hiddenColumns.has(key)).map(fieldOf))} onReload={() => { table.dropStale(); void refetch(); }} />}
      {data && !drawsGrid && <Card className="py-0"><Empty><EmptyDescription>{empty}</EmptyDescription></Empty></Card>}
      {drawsGrid && (
        <ListCells shared={shared}><div ref={box} data-list data-table={table ? true : undefined} {...(table && cells.watch)} onPointerDownCapture={() => setResting(lines)} onKeyDownCapture={(e) => { if (table) cells.watch.onKeyDownCapture(e); if (!e.defaultPrevented) flipWithKey(e); }}>
          <CargoDataGrid<Line<T>> ref={hold} columns={gridColumns} rowData={lines} getRowId={getRowId} loading={loading} height={table ? height.full : height.fitting(lines.map(keyOf))} empty={(table || setup) ? empty : undefined}
              rowHeight={ROW} headerHeight={ROW} rowSelection="none" headerMenu={false} defaultColumn={arrangeable && !open ? FIXED : FREE}
              validationMode={table ? 'highlight' : undefined} fillHandle={fillHandle} onCellValuesChanged={table ? cells.onCellValuesChanged : undefined}
              onEditStart={table && (() => table.setTyping(true))} onEditStop={table && (() => table.setTyping(false))}
              onCellClick={({ row: line, event }) => { if (onOpen && !(event.target as Element).closest('a, button')) onOpen(line.row); }}
              onCellDoubleClick={({ row: line, column, event }) => { if (!(event.target as Element).closest('a, button, [role=switch]')) flipRow(line, column.colId); }}
              cellMenu={setup ? NO_MENU : actions && cellMenu} onHeaderClick={setup ? ({ column }) => setup.choose(column.colId) : undefined}
              onFocusChanged={table && (() => table.choose(grid.current?.getFocusedCell()?.rowId ?? null))}
              onBeforeRowMove={(e) => {
                e.cancel();
                const [moved, target] = [e.nodes[0]?.data, e.target?.data];
                if (moved && target && !moved.isNew && !target.isNew && e.position !== 'inside') onMove?.(moved.row, target.row, e.position);
              }}
              onColumnResized={({ colId }) => keep(colId)} onColumnMoved={() => keep()} onColumnVisible={() => keep()} />
        </div></ListCells>
      )}
      {paged ? (
        <Pager sizes meta={paged} onPage={onPage!} hint={hint}>
          <RowPosition grid={drawnGrid} rows={rows.map((row) => String(rowKey(row)))} meta={paged} />
          {settings && (
            <ColumnMenu settings={settings} headers={new Map(columns.map(({ key, header }) => [key, header]))}
              onShow={(name, shown) => grid.current?.setColumnVisible(name, shown)}
              onForget={() => forget(startWith)} />
          )}
        </Pager>
      ) : drawsGrid && hint}
    </>
  );
}
