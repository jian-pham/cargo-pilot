'use client';
import { useTranslations } from 'next-intl';
import { createContext, type KeyboardEvent, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
import type { ColumnEdit, RowEditing } from './rowEditing';
import { type RowAction, type RowActions, RowMenu } from './RowMenu';
import { type EditLook, type Line, lookOf, useOpenRow } from './useOpenRow';

export type ListColumn<T> = { key: string; header: string; cell: (row: T) => ReactNode; width?: number;
  /** For a column without `width`: when there is less room, the list scrolls sideways. */
  minWidth?: number;
  /** Long text goes on to more lines and makes its row higher, instead of being cut off. */
  wrap?: true;
  /** For a list with `editing`: how the column is edited in its row. */
  edit?: ColumnEdit<T>;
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
  /** Records are added and changed in their row, with the editors of the grid. The columns say with `edit` which. It needs `actions`. */
  editing?: RowEditing<T>;
  /** A click anywhere on a row, only where the row is itself the thing to set, such as a shortcut. A record has `actions`. */
  onOpen?: (row: T) => void;
  /** Rows can be dragged by a handle in the first column. The list does not move them itself: it shows what `query` says after that. */
  onMove?: (row: T, target: T, position: 'before' | 'after') => void;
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
type Shared<T> = {
  columns: ListColumn<T>[]; keyOf: (line: Line<T>) => string | number; drawn: (id: string | number, height: number) => void; isOpen?: (row: T) => boolean;
  shownTyped: (key: string, line: Line<T>, cell: (row: T) => ReactNode) => ReactNode | undefined;
  /** The last cell: the menu. */
  last: (line: Line<T>) => ReactNode;
};
const Columns = createContext<Shared<never> | null>(null);

function Cell({ name, line }: { name: string; line: Line<unknown> }) {
  const { columns, keyOf, drawn, isOpen, shownTyped, last } = useContext(Columns)! as unknown as Shared<unknown>;
  const column = columns.find(({ key }) => key === name);
  const wrap = column?.wrap;
  const key = keyOf(line);
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (wrap) drawn(key, text.current!.offsetHeight); }, [wrap, drawn, key, line]);
  const content = name === ACTIONS ? last(line) : column && (shownTyped(name, line, column.cell) ?? (line.isNew ? null : column.cell(line.row)));
  // The grid draws a pinned column in a row of its own, so every cell says that its record is open (grid.css).
  return <span ref={text} data-open={(!line.isNew && isOpen?.(line.row)) || undefined} className={wrap ? 'block py-2 whitespace-normal' : `
    block truncate
  `}>{content}</span>;
}

/**
 * A list in the data grid like every other table (ADR 0012): rows, loading, failure, nothing found, the way to other pages, and,
 * with `editing`, the row that is added or changed. The backend searches and sorts, so the grid does not: it knows only the page that it shows.
 */
export function CargoListGrid<T>({ columns, query, rowKey, empty, actions, editing, onOpen, onMove, toRow, onPage, arrangeable }: Props<T>) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, isPlaceholderData, refetch } = query;
  const rows = data?.data ?? NONE;

  // The grid starts anew with every new array of columns, so it gets another one only when the headings change.
  const hasActions = actions !== undefined;
  const moves = onMove !== undefined;
  const headings = JSON.stringify(columns.map(({ key, header, width, minWidth, edit }) => ({ key, header, width, minWidth, look: edit && lookOf(edit) })));
  const screen = useTab()?.screen ?? null;
  const { settings, ready, failed, arrange, forget } = useColumnSettings(arrangeable ? screen : null);
  const [drawnGrid, setDrawnGrid] = useState<GridApi<Line<T>> | null>(null);
  const loading = !data || isPlaceholderData || !ready;
  /** The rows while the menu of one is open. New ones would draw that row again and take the menu away, so they wait. */
  const [resting, setResting] = useState<Line<T>[] | null>(null);
  const opened = useOpenRow({ editing, columns, rows, ready: !loading, rowKey, grid: drawnGrid, refetch, menuOpen: resting !== null });
  const { keyOf, editorOf, held } = opened;
  const lines = resting ?? opened.lines;
  const drawsGrid = held || (data?.data.length !== 0 && (data !== undefined || error == null));
  // For the same reason it does not follow the arrangement that the user makes in it: it shows that one already. A grid that comes back
  // after nothing was found is a new one, and starts from what is kept by then.
  const now = { headings, ready, drawsGrid, columns: settings?.columns };
  const [start, setStart] = useState(now);
  // New columns would close the row that is edited.
  if (start.drawsGrid !== drawsGrid || (!held && (start.headings !== headings || start.ready !== ready))) setStart(now);
  const canEdit = editing !== undefined;
  const gridColumns = useMemo(
    () => [
      ...arranged(JSON.parse(start.headings) as (Omit<ListColumn<T>, 'cell' | 'wrap' | 'edit'> & { look?: EditLook })[], start.columns ?? []).map(({ key, header, width, minWidth = 100, hidden, look }, i): ColumnDef<Line<T>> => ({
      colId: key,
      header,
      hidden,
      rowDrag: moves && i === 0,
      ...(width ? { width } : { flex: 1, minWidth }),
      ...(canEdit && look && editorOf(key, look)),
      renderer: ({ row: line }) => <Cell name={key} line={line} />,
      })),
      ...(hasActions ? [{ colId: ACTIONS, header: '', width: 40, pinned: 'right', movable: false, resizable: false, renderer: ({ row: line }) => <Cell name={ACTIONS} line={line} /> } satisfies ColumnDef<Line<T>>] : []),
    ],
    [start, hasActions, moves, canEdit, editorOf],
  );

  // The grid would measure a row before React has drawn into it, so a cell with long text says how high it is.
  const grid = useRef<GridApi<Line<T>>>(null);
  const hold = useCallback((api: GridApi<Line<T>> | null) => { grid.current = api; setDrawnGrid(api); }, []);
  // The grid draws all its rows anew when an option is another one. During a press that takes the button away before its click.
  const latestKey = useRef(keyOf);
  useEffect(() => { latestKey.current = keyOf; });
  const getRowId = useCallback((line: Line<T>) => latestKey.current(line), []);
  // The open row stays where it is.
  const at = toRow === undefined || held ? -1 : lines.findIndex((line) => keyOf(line) === toRow);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (at < 0 || !drawnGrid) return;
    drawnGrid.scrollToRow(at);
    // That scrolls inside the grid only, and the grid may itself reach below the screen. It draws its rows a little later, so for some
    // frames the row is looked for by its key: what stands at that place now may still be another one.
    let left = 10;
    let frame = requestAnimationFrame(function show() {
      box.current?.querySelector(`[data-row-id="${CSS.escape(String(toRow))}"]`)?.scrollIntoView({ block: 'nearest' });
      if (--left) frame = requestAnimationFrame(show);
    });
    return () => cancelAnimationFrame(frame);
  }, [drawnGrid, at, toRow]);
  const heights = useRef(new Map<string | number, number>());
  const [tall, setTall] = useState<ReadonlyMap<string | number, number>>(new Map());
  const drawn = useCallback((id: string | number, height: number) => {
    if (height <= (heights.current.get(id) ?? ROW)) return;
    heights.current.set(id, height);
    grid.current?.setRowHeight(id, height);
    setTall(new Map(heights.current));
  }, []);
  const rowsHeight = lines.length ? lines.reduce((sum, line) => sum + (tall.get(keyOf(line)) ?? ROW), 0) : ROW * 5;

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
  /** As the keys and the double press of gridnova open a row. What may be changed is what its menu says. */
  function startEdit(line: Line<T>, column: string) {
    const edit = held ? undefined : actions?.of(line.row).find(({ key, disabled }) => key === 'edit' && !disabled);
    edit?.run(column);
    return edit !== undefined;
  }
  function openWithKey(e: KeyboardEvent) {
    if (held || (e.key !== 'F2' && e.key !== 'Enter') || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || (e.target as Element).closest('a, button, [role=switch], [role=menu]')) return;
    const cell = grid.current?.getFocusedCell();
    const line = cell && lines.find((one) => String(keyOf(one)) === cell.rowId);
    if (!line || !startEdit(line, cell.colId)) return;
    e.preventDefault();
    e.stopPropagation();
  }
  const shared: Shared<T> = {
    columns, keyOf, drawn, isOpen: actions?.isOpen, shownTyped: opened.shownTyped,
    last: (line) => (actions && !line.isNew && !opened.isOpen(line) && <RowMenu row={line.row} actions={actions} onAsk={setAsked} onOpenChange={(open) => setResting(open ? lines : null)} />),
  };

  return (
    <>
      {error != null && (
        <Notice tone={toneOf(statusOf(error))} status={statusOf(error)} action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>
      )}
      {failed && <Notice tone="error">{t(failed === 'load' ? 'columnsNotLoaded' : 'columnsNotSaved')}</Notice>}
      {opened.notices}
      {data?.data.length === 0 && !held && <Card className="py-0"><Empty><EmptyDescription>{empty}</EmptyDescription></Empty></Card>}
      {drawsGrid && (
        <Columns value={shared as unknown as Shared<never>}><div ref={box} data-list {...(canEdit && { ...opened.watch, onKeyDownCapture: held ? opened.watch.onKeyDownCapture : openWithKey })}>
          <CargoDataGrid<Line<T>> ref={hold} columns={gridColumns} rowData={lines} getRowId={getRowId} loading={loading && !held} height={Math.min(rowsHeight, ROW * MOST_ROWS) + ROW + 2}
              rowHeight={ROW} headerHeight={ROW} rowSelection="none" headerMenu={false} defaultColumn={arrangeable && !open ? FIXED : FREE}
              rowValidator={canEdit ? opened.rowValidator : undefined} onRowEditStop={canEdit ? opened.onRowEditStop : undefined}
              onCellClick={({ row: line, event }) => { if (onOpen && !(event.target as Element).closest('a, button')) onOpen(line.row); }}
              onCellDoubleClick={canEdit ? ({ row: line, column, event }) => { if (!(event.target as Element).closest('a, button, [role=switch]')) startEdit(line, column.colId); } : undefined}
              onFocusChanged={editing && (() => { if (!held) editing.choose(grid.current?.getFocusedCell()?.rowId ?? null); })}
              onBeforeRowMove={(e) => {
                e.cancel();
                const [moved, target] = [e.nodes[0]?.data, e.target?.data];
                if (moved && target && !held && e.position !== 'inside') onMove?.(moved.row, target.row, e.position);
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
