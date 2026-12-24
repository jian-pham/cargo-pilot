'use client';
import { useTranslations } from 'next-intl';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useErrorText } from '@/common/api/errors';
import type { Envelope } from '@/common/api/types';
import { type ColumnDef, DataGrid, type GridApi } from '@/common/grid/DataGrid';
import { Button } from '@/common/ui/button';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { Notice } from './Notice';
import { Pager } from './Pager';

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
};

const NONE: never[] = [];
const ROW = 36;
/** A longer list scrolls inside the grid, below its heading. */
const MOST_ROWS = 15;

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
export function ListTable<T>({ columns, query, rowKey, empty, onOpen, onPage }: Props<T>) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, isPlaceholderData, refetch } = query;
  const rows = data?.data ?? NONE;

  // The grid starts anew with every new array of columns, so it gets another one only when the headings change.
  const headings = JSON.stringify(columns.map(({ key, header, width }) => ({ key, header, width })));
  const gridColumns = useMemo(
    () => (JSON.parse(headings) as Omit<ListColumn<T>, 'cell' | 'wrap'>[]).map(({ key, header, width }): ColumnDef<T> => ({
      colId: key,
      header,
      ...(width ? { width } : { flex: 1, minWidth: 100 }),
      renderer: ({ row }) => <Cell name={key} row={row} />,
    })),
    [headings],
  );

  // The grid would measure a row before React has drawn into it, so a cell with long text says how high it is.
  const grid = useRef<GridApi<T>>(null);
  const heights = useRef(new Map<string | number, number>());
  const drawn = useCallback((id: string | number, height: number) => {
    if (height <= (heights.current.get(id) ?? ROW)) return;
    heights.current.set(id, height);
    grid.current?.setRowHeight(id, height);
  }, []);
  const shared = useMemo(() => ({ columns, rowKey, drawn }), [columns, rowKey, drawn]);

  return (
    <>
      {error != null && (
        <Notice tone="error" action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>
      )}
      {data?.data.length === 0 && <Card className="py-0"><Empty><EmptyDescription>{empty}</EmptyDescription></Empty></Card>}
      {data?.data.length !== 0 && (data || error == null) && (
        <Columns value={shared}>
          <DataGrid<T> ref={grid} columns={gridColumns} rowData={rows} getRowId={rowKey} loading={!data || isPlaceholderData} height={ROW * (Math.min(rows.length || 5, MOST_ROWS) + 1) + 2}
            rowHeight={ROW} headerHeight={ROW} rowSelection="none"
            onCellClick={({ row, event }) => { if (onOpen && !(event.target as Element).closest('a, button')) onOpen(row); }} headerMenu={false} defaultColumn={{ sortable: false, filter: false }} />
        </Columns>
      )}
      {onPage && data?.meta && data.meta.total > 0 && <Pager meta={data.meta} onPage={onPage} />}
    </>
  );
}
