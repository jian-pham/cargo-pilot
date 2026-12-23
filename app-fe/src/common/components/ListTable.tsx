'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { useErrorText } from '@/common/api/errors';
import type { Envelope } from '@/common/api/types';
import { type ColumnDef, DataGrid } from '@/common/grid/DataGrid';
import { Button } from '@/common/ui/button';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { Notice } from './Notice';
import { Pager } from './Pager';

/** `cell` may use only the row and what never changes while the list is open: cells are not drawn again for anything else. */
export type ListColumn<T> = { key: string; header: string; cell: (row: T) => ReactNode; width?: number; className?: string };
type Query<T> = { data?: Envelope<T[]>; error: unknown; isPlaceholderData: boolean; refetch: () => unknown };
type Props<T> = {
  columns: ListColumn<T>[];
  /** The result of a list hook, as it is. */
  query: Query<T>;
  rowKey: (row: T) => string | number;
  /** What to say when there is no row. */
  empty: string;
  /** Leave it out for a list that always fits on one page. */
  onPage?: (page: number) => void;
};

const NONE: never[] = [];
const ROW = 36;
/** A longer list scrolls inside the grid, below its heading. */
const MOST_ROWS = 15;

/**
 * A list that is read, not edited, in the data grid like every other table (ADR 0012): rows, loading, failure, nothing found,
 * and the way to other pages. The backend searches and sorts, so the grid does not: it knows only the page that it shows.
 */
export function ListTable<T>({ columns, query, rowKey, empty, onPage }: Props<T>) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, isPlaceholderData, refetch } = query;
  const rows = data?.data ?? NONE;

  // The grid starts anew with every new array of columns, so it gets another one only when the headings change.
  const latest = useRef(columns);
  useEffect(() => { latest.current = columns; });
  const headings = JSON.stringify(columns.map(({ key, header, width, className }) => ({ key, header, width, className })));
  const gridColumns = useMemo(
    () => (JSON.parse(headings) as Omit<ListColumn<T>, 'cell'>[]).map(({ key, header, width, className }): ColumnDef<T> => ({
      colId: key,
      header,
      ...(width ? { width } : { flex: 1, minWidth: 100 }),
      renderer: ({ row }) => <span className={className}>{latest.current.find((column) => column.key === key)?.cell(row)}</span>,
    })),
    [headings],
  );

  return (
    <>
      {error != null && (
        <Notice tone="error" action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>
      )}
      {data?.data.length === 0 && <Card className="py-0"><Empty><EmptyDescription>{empty}</EmptyDescription></Empty></Card>}
      {data?.data.length !== 0 && (data || error == null) && (
        <DataGrid<T> columns={gridColumns} rowData={rows} getRowId={rowKey} loading={!data || isPlaceholderData} height={ROW * (Math.min(rows.length || 5, MOST_ROWS) + 1) + 2}
          rowHeight={ROW} headerHeight={ROW} rowSelection="none" headerMenu={false} defaultColumn={{ sortable: false, filter: false }} />
      )}
      {onPage && data?.meta && data.meta.total > 0 && <Pager meta={data.meta} onPage={onPage} />}
    </>
  );
}
