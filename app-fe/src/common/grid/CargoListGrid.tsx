'use client';
import { Undo2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, type KeyboardEvent, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { statusOf, toneOf } from '@/common/api/http';
import type { Envelope } from '@/common/api/types';
import type { CellMenuParams, MenuItem } from 'gridnova-react';
import { type ColumnDef, CargoDataGrid, type GridApi } from './CargoDataGrid';
import { useTab } from '@/common/navigation/tab-context';
import { ColumnMenu } from '@/common/settings/ColumnMenu';
import { useColumnSettings } from '@/common/settings/hooks';
import type { ColumnChoice } from '@/common/settings/types';
import { Button } from '@/common/ui/button';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { Notice } from '@/common/components/Notice';
import { Pager } from '@/common/components/Pager';
import type { Paging } from '@/common/navigation/address';
import type { ColumnEdit, RowEditing } from './rowEditing';
import { menuItems, type RowActions } from './rowActions';
import { RowPosition } from './RowPosition';
import { TableNotices } from './TableNotices';
import type { TableEditing } from './tableEditing';
import { type EditLook, type Line, lookOf, useOpenRow } from './useOpenRow';
import { useTableCells } from './useTableCells';

export type ListColumn<T> = { key: string; header: string; cell: (row: T) => ReactNode; width?: number;
  /** For a column without `width`: when there is less room, the list scrolls sideways. */
  minWidth?: number;
  /** Long text goes on to more lines and makes its row higher, instead of being cut off. */
  wrap?: true;
  /** For a list with `table` or `editing`: how the column is edited. */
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
  /** What a double click and a right click on a row do. A single click only chooses it. */
  actions?: RowActions<T>;
  /** Records are added and changed in their row, with the editors of the grid. The columns say with `edit` which. */
  editing?: RowEditing<T>;
  /** Its cells are edited, and the changes saved together (ADR 0030). The usual way; `editing` is for the screens that still save row by row. */
  table?: TableEditing<T>;
  /** A click anywhere on a row, only where the row is itself the thing to set, such as a shortcut. A record has `actions`. */
  onOpen?: (row: T) => void;
  /** Rows can be dragged by a handle in the first column. The list does not move them itself: it shows what `query` says after that. */
  onMove?: (row: T, target: T, position: 'before' | 'after') => void;
  /** The key of a row to scroll to, such as the one that a link asked for. */
  toRow?: string | number;
  /** Leave it out for a list that always fits on one page. */
  onPage?: (next: Paging) => void;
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
const heightOf = (rows: number) => Math.min(rows, ROW * MOST_ROWS) + ROW + 2;
/** In pixels, the most that the backend keeps. */
const WIDEST = 2000;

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
  /** For a table that is saved as a whole: whether the row waits, and what the backend said about this cell. */
  waits: (line: Line<T>) => 'added' | 'changed' | undefined; refusal: (line: Line<T>, column: string) => string | undefined;
  isEdited: (column: string, line: Line<T>) => boolean;
};
const Columns = createContext<Shared<never> | null>(null);

function Cell({ name, line }: { name: string; line: Line<unknown> }) {
  const { columns, keyOf, drawn, isOpen, shownTyped, waits, refusal, isEdited } = useContext(Columns)! as unknown as Shared<unknown>;
  const column = columns.find(({ key }) => key === name);
  const wrap = column?.wrap;
  const key = keyOf(line);
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (wrap) drawn(key, text.current!.offsetHeight); }, [wrap, drawn, key, line]);
  const content = column && (shownTyped(name, line, column.cell) ?? (line.isNew ? null : column.cell(line.row)));
  const refused = refusal(line, name);
  // The grid draws the row itself, so its cells say that the record is open, or not saved yet (grid.css).
  return <span ref={text} data-draft={waits(line)} data-edited={isEdited(name, line) || undefined} data-refused={refused !== undefined || undefined} title={refused} data-open={(!line.isNew && isOpen?.(line.row)) || undefined} className={wrap ? `
    block py-2 whitespace-normal
  ` : `block truncate`}>{content}</span>;
}

/**
 * A list in the data grid like every other table (ADR 0012): rows, loading, failure, nothing found, the way to other pages, and,
 * with `editing`, the row that is added or changed. The backend searches and sorts, so the grid does not: it knows only the page that it shows.
 */
export function CargoListGrid<T>({ columns, query, rowKey, empty, actions, editing, table, onOpen, onMove, toRow, onPage, arrangeable }: Props<T>) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, isPlaceholderData, refetch } = query;
  const rows = data?.data ?? NONE;

  // The grid starts anew with every new array of columns, so it gets another one only when the headings change.
  const moves = onMove !== undefined;
  const headings = JSON.stringify(columns.map(({ key, header, width, minWidth, edit }) => ({ key, header, width, minWidth, look: edit && lookOf(edit) })));
  const screen = useTab()?.screen ?? null;
  const { settings, ready, failed, arrange, forget } = useColumnSettings(arrangeable ? screen : null);
  const [drawnGrid, setDrawnGrid] = useState<GridApi<Line<T>> | null>(null);
  const loading = !data || isPlaceholderData || !ready;
  const opened = useOpenRow({ editing, columns, rows, ready: !loading, rowKey, grid: drawnGrid, refetch });
  const cells = useTableCells({ table, columns, rows, ready: !loading || error != null, grid: drawnGrid });
  const { held } = opened;
  const editorOf = table ? cells.editorOf : opened.editorOf;
  const keyOf = table ? (line: Line<T>) => table.rowKey(line.row) : opened.keyOf;
  const present = table ? cells.lines : opened.lines;
  /** The rows during a press. New ones would draw the pressed row anew, and a button that is gone when it is let go gets no click. */
  const [resting, setResting] = useState<Line<T>[] | null>(null);
  const lines = held ? opened.lines : resting ?? present;
  const pressing = resting !== null;
  useEffect(() => {
    if (!pressing) return;
    // The click and the drop come right after the mouse is let go, before the timer.
    const letGo = () => setTimeout(() => setResting(null));
    const ends = ['pointerup', 'pointercancel', 'blur'] as const;
    for (const end of ends) window.addEventListener(end, letGo);
    return () => { for (const end of ends) window.removeEventListener(end, letGo); };
  }, [pressing]);
  // One whose cells are edited stays also without a row, so that a new one appears in it.
  const drawsGrid = held || ((!data || table !== undefined || present.length !== 0) && (data !== undefined || error == null));
  // For the same reason it does not follow the arrangement that the user makes in it: it shows that one already. A grid that comes back
  // after nothing was found is a new one, and starts from what is kept by then.
  const now = { headings, ready, drawsGrid, columns: settings?.columns };
  const [start, setStart] = useState(now);
  // New columns would close the row that is edited.
  if (start.drawsGrid !== drawsGrid || (!held && (start.headings !== headings || start.ready !== ready))) setStart(now);
  const canEdit = editing !== undefined || table !== undefined;
  const gridColumns = useMemo(
    () => arranged(JSON.parse(start.headings) as (Omit<ListColumn<T>, 'cell' | 'wrap' | 'edit'> & { look?: EditLook })[], start.columns ?? []).map(({ key, header, width, minWidth = 100, hidden, look }, i): ColumnDef<Line<T>> => ({
      colId: key,
      header,
      hidden,
      rowDrag: moves && i === 0,
      ...(width ? { width } : { flex: 1, minWidth }),
      ...(canEdit && look && editorOf(key, look)),
      renderer: ({ row: line }) => <Cell name={key} line={line} />,
    })),
    [start, moves, canEdit, editorOf],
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
    arrange(held.map(({ colId, width, hidden = false }) => ({ name: colId, hidden, width: colId === sized && width ? Math.min(Math.round(width), WIDEST) : widths.get(colId) ?? null })));
  }

  /** A double click, or a key: the editors of the row where it is changed there, otherwise its record. Whether something was there to open. */
  function openRow(line: Line<T>, column: string) {
    // A cell that can be edited opens by itself.
    if (held || (table && cells.canEdit(line, column))) return false;
    if (table?.stateOf(String(keyOf(line))) === 'added') return false;
    if (editing?.edit(line.row, keyOf(line), column)) return true;
    if (actions?.open) actions.open(line.row);
    else return false;
    return true;
  }
  function openWithKey(e: KeyboardEvent) {
    if (!(e.key === 'Enter' || (e.key === 'F2' && editing)) || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || (e.target as Element).closest('a, button, [role=switch], [role=menu]')) return;
    const cell = grid.current?.getFocusedCell();
    const line = cell && lines.find((one) => String(keyOf(one)) === cell.rowId);
    if (!line || !openRow(line, cell.colId)) return;
    e.preventDefault();
    e.stopPropagation();
  }
  /** A row that waits can be taken back alone. A new one has no record yet to view. */
  const entriesOf = (line: Line<T>) => {
    const key = String(keyOf(line));
    const state = table?.stateOf(key);
    return [...(state ? [{ key: 'undo', label: t(state === 'added' ? 'undoNew' : 'undoRow'), icon: Undo2Icon, run: () => table!.undo(key) }] : []), ...(state === 'added' ? [] : actions!.of(line.row))];
  };
  const latest = useRef({ entriesOf, lines, keyOf, editing });
  useEffect(() => { latest.current = { entriesOf, lines, keyOf, editing }; });
  const hasMenu = actions !== undefined;
  /** Ours, then those of gridnova, which has some only with options that no list uses yet. Its ways to move a row know nothing of the levels of a tree. */
  const cellMenu = useCallback(({ row: line, items }: CellMenuParams<Line<T>>): MenuItem[] => {
    const { entriesOf, lines, keyOf, editing } = latest.current;
    const key = keyOf(line);
    // Within several selected cells the grid leaves the mark where it was.
    if (grid.current?.getFocusedCell()?.rowId !== String(key)) grid.current?.setFocusedCell(lines.findIndex((one) => keyOf(one) === key), 0);
    editing?.choose(String(key));
    const own = menuItems(entriesOf(line), (chosen) => {
      const { entriesOf, lines, keyOf } = latest.current;
      const now = lines.find((one) => keyOf(one) === key);
      if (now) entriesOf(now).find((one) => one.key === chosen && !one.disabled)?.run();
    });
    const others = items.filter((item) => item === 'separator' || !item.id?.startsWith('moveRow'));
    return own.length && others.length ? [...own, 'separator', ...others] : [...own, ...others];
  }, []);
  const shared: Shared<T> = { columns, keyOf, drawn, isOpen: actions?.isOpen, shownTyped: table ? cells.shownTyped : opened.shownTyped,
    isEdited: (column, line) => table !== undefined && cells.isEdited(column, line),
    waits: (line) => table?.stateOf(String(keyOf(line))),
    refusal: (line, column) => table?.refusals.find(({ key }) => key === String(keyOf(line)))?.fields.find(({ field }) => field === (columns.find((one) => one.key === column)?.edit?.field ?? column))?.message };

  const fieldOf = ({ key, edit }: ListColumn<T>) => edit?.field ?? key;
  const hiddenColumns = new Set(settings?.columns.filter(({ hidden }) => hidden).map(({ name }) => name));
  const paged = onPage && data?.meta && data.meta.total > 0 ? data.meta : null;
  // Nothing on a row shows what a double click and a right click do, and the owner wants no button there.
  const hint = actions && <p className="text-xs text-muted-foreground max-md:hidden">{t(table ? 'tableHint' : editing ? 'editHint' : actions.open ? 'openHint' : 'menuHint')}</p>;
  return (
    <>
      {error != null && (
        <Notice tone={toneOf(statusOf(error))} status={statusOf(error)} action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>
      )}
      {failed && <Notice tone="error">{t(failed === 'load' ? 'columnsNotLoaded' : 'columnsNotSaved')}</Notice>}
      {opened.notices}
      {table && <TableNotices table={table} headers={new Map(columns.map((column) => [fieldOf(column), column.header]))}
        marked={new Set(columns.filter(({ key }) => !hiddenColumns.has(key)).map(fieldOf))} onReload={() => { table.dropStale(); void refetch(); }} />}
      {data && !drawsGrid && <Card className="py-0"><Empty><EmptyDescription>{empty}</EmptyDescription></Empty></Card>}
      {drawsGrid && (
        <Columns value={shared as unknown as Shared<never>}><div ref={box} data-list data-table={table ? true : undefined} {...(table ? cells.watch : opened.watch)} onPointerDownCapture={() => { if (!held) setResting(lines); }} onKeyDownCapture={(e) => { if (table) cells.watch.onKeyDownCapture(e); if (held) opened.watch.onKeyDownCapture(e); else if (!e.defaultPrevented) openWithKey(e); }}>
          <CargoDataGrid<Line<T>> ref={hold} columns={gridColumns} rowData={lines} getRowId={getRowId} loading={loading && !held} height={heightOf(table ? Infinity : rowsHeight)} empty={table && empty}
              rowHeight={ROW} headerHeight={ROW} rowSelection="none" headerMenu={false} defaultColumn={arrangeable && !open ? FIXED : FREE}
              rowValidator={editing ? opened.rowValidator : undefined} onRowEditStop={editing ? opened.onRowEditStop : undefined}
              validationMode={table ? 'highlight' : undefined} onCellValuesChanged={table ? cells.onCellValuesChanged : undefined}
              onEditStart={table && (() => table.setTyping(true))} onEditStop={table && (() => table.setTyping(false))}
              onCellClick={({ row: line, event }) => { if (onOpen && !(event.target as Element).closest('a, button')) onOpen(line.row); }}
              onCellDoubleClick={({ row: line, column, event }) => { if (!(event.target as Element).closest('a, button, [role=switch]')) openRow(line, column.colId); }}
              cellMenu={hasMenu ? cellMenu : undefined}
              onFocusChanged={editing && (() => { if (!held) editing.choose(grid.current?.getFocusedCell()?.rowId ?? null); })}
              onBeforeRowMove={(e) => {
                e.cancel();
                const [moved, target] = [e.nodes[0]?.data, e.target?.data];
                if (moved && target && !held && e.position !== 'inside') onMove?.(moved.row, target.row, e.position);
              }}
              onColumnResized={({ colId }) => keep(colId)} onColumnMoved={() => keep()} onColumnVisible={() => keep()} />
        </div></Columns>
      )}
      {paged ? (
        <Pager sizes meta={paged} onPage={onPage!} hint={hint}>
          <RowPosition grid={drawnGrid} rows={rows.map((row) => String(rowKey(row)))} meta={paged} />
          {open && (
            <ColumnMenu settings={open} headers={new Map(columns.map(({ key, header }) => [key, header]))}
              onShow={(name, shown) => grid.current?.setColumnVisible(name, shown)}
              onForget={() => forget((company) => setStart({ ...now, columns: company }))} />
          )}
        </Pager>
      ) : drawsGrid && hint}
    </>
  );
}
