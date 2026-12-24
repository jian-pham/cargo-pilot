'use client';
import { useTranslations } from 'next-intl';
import { createContext, type MouseEvent, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
import { isPlainClick } from '@/common/navigation/links';
import { Notice } from '@/common/components/Notice';
import { Pager } from '@/common/components/Pager';
import { PanelAnswer } from '@/common/components/RecordPanel';

export type ListColumn<T> = { key: string; header: string; cell: (row: T) => ReactNode; width?: number;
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
  /** A click anywhere on a row, for a list with a panel beside it. The keyboard uses the link in the row. */
  onOpen?: (row: T) => void;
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

/** As somebody arranged them. A column that the arrangement does not know stands at the end. */
function arranged<T extends { key: string; width?: number }>(columns: T[], by: ColumnChoice[]) {
  const place = (key: string) => { const at = by.findIndex(({ name }) => name === key); return at < 0 ? by.length : at; };
  return columns.toSorted((a, b) => place(a.key) - place(b.key)).map((column) => {
    const { width, hidden = false } = by.find(({ name }) => name === column.key) ?? {};
    return { ...column, width: width ?? column.width, hidden };
  });
}

/** The columns as they are now. The grid keeps its own cells, so what a cell shows besides its row comes through here. */
type Shared<T> = { columns: ListColumn<T>[]; rowKey: (row: T) => string | number; drawn: (id: string | number, height: number) => void };
const Columns = createContext<Shared<never>>({ columns: [], rowKey: () => 0, drawn: () => {} });

function Cell({ name, row }: { name: string; row: unknown }) {
  const { columns, rowKey, drawn } = useContext(Columns);
  const column = columns.find(({ key }) => key === name);
  const wrap = column?.wrap;
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (wrap) drawn(rowKey(row as never), text.current!.offsetHeight); }, [wrap, drawn, rowKey, row]);
  return <span ref={text} className={wrap ? 'block py-2 whitespace-normal' : 'block truncate'}>{column?.cell(row as never)}</span>;
}

/**
 * A list that is read, not edited, in the data grid like every other table (ADR 0012): rows, loading, failure, nothing found,
 * and the way to other pages. The backend searches and sorts, so the grid does not: it knows only the page that it shows.
 */
export function CargoListGrid<T>({ columns, query, rowKey, empty, onOpen, onPage, arrangeable }: Props<T>) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, isPlaceholderData, refetch } = query;
  const rows = data?.data ?? NONE;

  // The grid starts anew with every new array of columns, so it gets another one only when the headings change.
  const headings = JSON.stringify(columns.map(({ key, header, width }) => ({ key, header, width })));
  const screen = useTab()?.screen ?? null;
  const { settings, ready, failed, arrange, forget } = useColumnSettings(arrangeable ? screen : null);
  const drawsGrid = data?.data.length !== 0 && (data !== undefined || error == null);
  // For the same reason it does not follow the arrangement that the user makes in it: it shows that one already. A grid that comes back
  // after nothing was found is a new one, and starts from what is kept by then.
  const now = { headings, ready, drawsGrid, columns: settings?.columns };
  const [start, setStart] = useState(now);
  if (start.headings !== headings || start.ready !== ready || start.drawsGrid !== drawsGrid) setStart(now);
  const gridColumns = useMemo(
    () => arranged(JSON.parse(start.headings) as Omit<ListColumn<T>, 'cell' | 'wrap'>[], start.columns ?? []).map(({ key, header, width, hidden }): ColumnDef<T> => ({
      colId: key,
      header,
      hidden,
      ...(width ? { width } : { flex: 1, minWidth: 100 }),
      renderer: ({ row }) => <Cell name={key} row={row} />,
    })),
    [start],
  );

  // The grid would measure a row before React has drawn into it, so a cell with long text says how high it is.
  const grid = useRef<GridApi<T>>(null);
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
    arrange(held.map(({ colId, width, hidden = false }) => ({ name: colId, hidden, width: colId === sized && width ? Math.min(Math.round(width), WIDEST) : widths.get(colId) ?? null })));
  }

  // A row opens on the click, which ends with the release, and the address follows later still. Until then the pressed row has the
  // colour of the open one (grid.css), or the row that was open would light up again under the new focus.
  const answer = useContext(PanelAnswer);
  const [pressed, setPressed] = useState<string | null>(null);
  if (pressed !== null && pressed !== answer) setPressed(null);
  function press(e: MouseEvent) {
    const cell = (e.target as Element).closest('.gn-row .gn-cell');
    if (!onOpen || !cell || !isPlainClick(e)) return;
    // The row that is open already gets no answer, and needs no mark.
    if (cell.closest('.gn-row')!.querySelector('a[aria-current]')) return setPressed(null);
    setPressed(answer);
    // Released on another cell it is no click, so nothing opens.
    window.addEventListener('mouseup', (up) => { if (!cell.contains(up.target as Node)) setPressed(null); }, { once: true });
  }

  const shared = useMemo(() => ({ columns, rowKey, drawn }), [columns, rowKey, drawn]);

  return (
    <>
      {error != null && (
        <Notice tone={toneOf(statusOf(error))} status={statusOf(error)} action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>
      )}
      {failed && <Notice tone="error">{t(failed === 'load' ? 'columnsNotLoaded' : 'columnsNotSaved')}</Notice>}
      {data?.data.length === 0 && <Card className="py-0"><Empty><EmptyDescription>{empty}</EmptyDescription></Empty></Card>}
      {drawsGrid && (
        <Columns value={shared}>
          <div data-pressed={pressed !== null || undefined} onMouseDown={press}>
            <CargoDataGrid<T> ref={grid} columns={gridColumns} rowData={rows} getRowId={rowKey} loading={!data || isPlaceholderData || !ready} height={Math.min(rowsHeight, ROW * MOST_ROWS) + ROW + 2}
              rowHeight={ROW} headerHeight={ROW} rowSelection="none" headerMenu={false} defaultColumn={arrangeable && !open ? FIXED : FREE}
              onCellClick={({ row, event }) => { if (onOpen && !(event.target as Element).closest('a, button')) onOpen(row); }}
              onColumnResized={({ colId }) => keep(colId)} onColumnMoved={() => keep()} onColumnVisible={() => keep()} />
          </div>
        </Columns>
      )}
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
