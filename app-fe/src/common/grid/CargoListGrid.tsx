'use client';
import { useTranslations } from 'next-intl';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { statusOf, toneOf } from '@/common/api/http';
import type { Envelope } from '@/common/api/types';
import { type ColumnDef, CargoDataGrid, type GridApi } from './CargoDataGrid';
import { useTab } from '@/common/navigation/tab-context';
import { ColumnMenu } from '@/common/settings/ColumnMenu';
import { useColumnSettings } from '@/common/settings/hooks';
import type { ColumnChoice } from '@/common/settings/types';
import { Button } from '@/common/ui/button';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import { Pager } from '@/common/components/Pager';
import { type RowAction, type RowActions, RowMenu } from './RowMenu';

export type ListColumn<T> = { key: string; header: string; cell: (row: T) => ReactNode; width?: number;
  /** For a column without `width`: when there is less room, the list scrolls sideways. */
  minWidth?: number;
  /** Long text goes on to more lines and makes its row higher, instead of being cut off. */
  wrap?: true;
};
type Query<T> = { data?: Envelope<T[]>; error: unknown; isPlaceholderData: boolean; refetch: () => unknown };
type Props<T> = {
  columns: ListColumn<T>[];
  /** The result of a list hook, as it is. */
  query: Query<T>;
  rowKey: (row: T) => string | number;
  /** What to say when there is no row. */
  empty: string;
  /** The button at the end of each row, which stays in sight when the list is scrolled sideways, with what can be done with its record. A click on the row itself opens nothing. */
  actions?: RowActions<T>;
  /** A click anywhere on a row, only where the row is itself the thing to set, such as a shortcut. A record has `actions`. */
  onOpen?: (row: T) => void;
  /** Rows can be dragged by a handle in the first column. The list does not move them itself: it shows what `query` says after that. */
  onMove?: (row: T, target: T, position: 'before' | 'after') => void;
  /** The key of the row that the user chose with a click or the arrow keys, or null. */
  onChosen?: (key: string | null) => void;
  /** The key of a row to scroll to, such as the one that a link asked for. */
  toRow?: string | number;
  /** Leave it out for a list that always fits on one page. */
  onPage?: (page: number) => void;
  /** Users arrange its columns, which the settings file of the module names. The way to them stands beside the pages, so it needs `onPage`. */
  arrangeable?: true;
};

const NONE: never[] = [];
const FREE = { sortable: false, filter: false } as const;
/** While nothing could be kept, or the company decides for all. */
const FIXED = { ...FREE, movable: false, resizable: false } as const;
const ROW = 36;
/** A list higher than this many plain rows scrolls inside the grid, below its heading. */
const MOST_ROWS = 15;
/** In pixels, the most that the backend keeps. */
const WIDEST = 2000;
/** The column of the buttons. It belongs to the list, not to the columns that a user arranges. */
const ACTIONS = 'row-actions';

/** As somebody arranged them. A column that the arrangement does not know stands at the end. */
function arranged<T extends { key: string; width?: number }>(columns: T[], by: ColumnChoice[]) {
  const place = (key: string) => { const at = by.findIndex(({ name }) => name === key); return at < 0 ? by.length : at; };
  return columns.toSorted((a, b) => place(a.key) - place(b.key)).map((column) => {
    const { width, hidden = false } = by.find(({ name }) => name === column.key) ?? {};
    return { ...column, width: width ?? column.width, hidden };
  });
}

/** The columns as they are now. The grid keeps its own cells, so what a cell shows besides its row comes through here. */
type Shared<T> = { columns: ListColumn<T>[]; rowKey: (row: T) => string | number; drawn: (id: string | number, height: number) => void; isOpen?: (row: T) => boolean };
const Columns = createContext<Shared<never>>({ columns: [], rowKey: () => 0, drawn: () => {} });

function Cell({ name, row }: { name: string; row: unknown }) {
  const { columns, rowKey, drawn, isOpen } = useContext(Columns);
  const column = columns.find(({ key }) => key === name);
  const wrap = column?.wrap;
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (wrap) drawn(rowKey(row as never), text.current!.offsetHeight); }, [wrap, drawn, rowKey, row]);
  // The grid draws a pinned column in a row of its own, so every cell says that its record is open (grid.css).
  return <span ref={text} data-open={isOpen?.(row as never) || undefined} className={wrap ? 'block py-2 whitespace-normal' : `
    block truncate
  `}>{column?.cell(row as never)}</span>;
}

/**
 * A list that is read, not edited, in the data grid like every other table (ADR 0012): rows, loading, failure, nothing found,
 * and the way to other pages. The backend searches and sorts, so the grid does not: it knows only the page that it shows.
 */
export function CargoListGrid<T>({ columns, query, rowKey, empty, actions, onOpen, onMove, onChosen, toRow, onPage, arrangeable }: Props<T>) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, isPlaceholderData, refetch } = query;
  const rows = data?.data ?? NONE;

  // The grid starts anew with every new array of columns, so it gets another one only when the headings change.
  const hasActions = actions !== undefined;
  const moves = onMove !== undefined;
  const headings = JSON.stringify(columns.map(({ key, header, width, minWidth }) => ({ key, header, width, minWidth })));
  const screen = useTab()?.screen ?? null;
  const { settings, ready, failed, arrange, forget } = useColumnSettings(arrangeable ? screen : null);
  const drawsGrid = data?.data.length !== 0 && (data !== undefined || error == null);
  // For the same reason it does not follow the arrangement that the user makes in it: it shows that one already. A grid that comes back
  // after nothing was found is a new one, and starts from what is kept by then.
  const now = { headings, ready, drawsGrid, columns: settings?.columns };
  const [start, setStart] = useState(now);
  if (start.headings !== headings || start.ready !== ready || start.drawsGrid !== drawsGrid) setStart(now);
  const gridColumns = useMemo(
    () => [
      ...arranged(JSON.parse(start.headings) as Omit<ListColumn<T>, 'cell' | 'wrap'>[], start.columns ?? []).map(({ key, header, width, minWidth = 100, hidden }, i): ColumnDef<T> => ({
      colId: key,
      header,
      hidden,
      rowDrag: moves && i === 0,
      ...(width ? { width } : { flex: 1, minWidth }),
      renderer: ({ row }) => <Cell name={key} row={row} />,
      })),
      ...(hasActions ? [{ colId: ACTIONS, header: '', width: 40, pinned: 'right', movable: false, resizable: false, renderer: ({ row }) => <Cell name={ACTIONS} row={row} /> } satisfies ColumnDef<T>] : []),
    ],
    [start, hasActions, moves],
  );

  // The grid would measure a row before React has drawn into it, so a cell with long text says how high it is.
  const grid = useRef<GridApi<T>>(null);
  const [drawnGrid, setDrawnGrid] = useState<GridApi<T> | null>(null);
  const hold = useCallback((api: GridApi<T> | null) => { grid.current = api; setDrawnGrid(api); }, []);
  // The grid draws all its rows anew when an option is another one. During a press that takes the button away before its click.
  const latestKey = useRef(rowKey);
  useEffect(() => { latestKey.current = rowKey; });
  const getRowId = useCallback((row: T) => latestKey.current(row), []);
  const at = toRow === undefined ? -1 : rows.findIndex((row) => rowKey(row) === toRow);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (at < 0 || !drawnGrid) return;
    drawnGrid.scrollToRow(at);
    // That scrolls inside the grid only, and the grid may itself reach below the screen.
    const frame = requestAnimationFrame(() => box.current?.querySelector(`[data-r="${at}"]`)?.scrollIntoView({ block: 'nearest' }));
    return () => cancelAnimationFrame(frame);
  }, [drawnGrid, at]);
  const heights = useRef(new Map<string | number, number>());
  const [tall, setTall] = useState<ReadonlyMap<string | number, number>>(new Map());
  const drawn = useCallback((id: string | number, height: number) => {
    if (height <= (heights.current.get(id) ?? ROW)) return;
    heights.current.set(id, height);
    grid.current?.setRowHeight(id, height);
    setTall(new Map(heights.current));
  }, []);
  const rowsHeight = rows.length ? rows.reduce((sum, row) => sum + (tall.get(rowKey(row)) ?? ROW), 0) : ROW * 5;

  const open = settings && !settings.columnsLocked ? settings : null;
  /** Keeps what the grid shows now. Only a column that was made wider or narrower has a width: the others share the room. */
  function keep(sized?: string) {
    const held = grid.current?.getState(['columns']).columns;
    if (!open || !held) return;
    const widths = new Map(open.columns.map(({ name, width }) => [name, width]));
    arrange(held.filter(({ colId }) => colId !== ACTIONS).map(({ colId, width, hidden = false }) => ({ name: colId, hidden, width: colId === sized && width ? Math.min(Math.round(width), WIDEST) : widths.get(colId) ?? null })));
  }

  /** What waits for an answer. It is asked here, because the row may be drawn anew meanwhile. */
  const [asked, setAsked] = useState<RowAction | null>(null);
  const shared = useMemo(() => ({
    columns: actions ? [...columns, { key: ACTIONS, header: '', cell: (row: T) => <RowMenu row={row} actions={actions} onAsk={setAsked} /> }] : columns, rowKey, drawn, isOpen: actions?.isOpen,
  }), [columns, actions, rowKey, drawn]);

  return (
    <>
      {error != null && (
        <Notice tone={toneOf(statusOf(error))} status={statusOf(error)} action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>
      )}
      {failed && <Notice tone="error">{t(failed === 'load' ? 'columnsNotLoaded' : 'columnsNotSaved')}</Notice>}
      {data?.data.length === 0 && <Card className="py-0"><Empty><EmptyDescription>{empty}</EmptyDescription></Empty></Card>}
      {drawsGrid && (
        <Columns value={shared}><div ref={box}>
          <CargoDataGrid<T> ref={hold} columns={gridColumns} rowData={rows} getRowId={getRowId} loading={!data || isPlaceholderData || !ready} height={Math.min(rowsHeight, ROW * MOST_ROWS) + ROW + 2}
              rowHeight={ROW} headerHeight={ROW} rowSelection="none" headerMenu={false} defaultColumn={arrangeable && !open ? FIXED : FREE}
              onCellClick={({ row, event }) => { if (onOpen && !(event.target as Element).closest('a, button')) onOpen(row); }}
              onFocusChanged={onChosen && (() => onChosen(grid.current?.getFocusedCell()?.rowId ?? null))}
              onBeforeRowMove={(e) => {
                e.cancel();
                const [moved, target] = [e.nodes[0]?.data, e.target?.data];
                if (moved && target && e.position !== 'inside') onMove?.(moved, target, e.position);
              }}
              onColumnResized={({ colId }) => keep(colId)} onColumnMoved={() => keep()} onColumnVisible={() => keep()} />
        </div></Columns>
      )}
      <ConfirmDialog open={asked !== null} title={asked?.confirm?.title ?? ''} text={asked?.confirm?.text ?? ''} action={asked?.label ?? ''}
        onCancel={() => setAsked(null)} onConfirm={() => { asked?.run(); setAsked(null); }} />
      {onPage && data?.meta && data.meta.total > 0 && (
        <Pager meta={data.meta} onPage={onPage}>
          {open && (
            <ColumnMenu settings={open} headers={new Map(columns.map(({ key, header }) => [key, header]))}
              onShow={(name, shown) => grid.current?.setColumnVisible(name, shown)}
              onForget={() => forget((company) => setStart({ ...now, columns: company }))} />
          )}
        </Pager>
      )}
    </>
  );
}
