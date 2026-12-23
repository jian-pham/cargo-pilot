'use client';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useErrorText } from '@/common/api/errors';
import type { Envelope } from '@/common/api/types';
import { Button } from '@/common/ui/button';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/common/ui/table';
import { Notice } from './Notice';
import { Pager } from './Pager';

export type ListColumn<T> = { key: string; header: string; cell: (row: T) => ReactNode; className?: string };
type Query<T> = { data?: Envelope<T[]>; error: unknown; isPlaceholderData: boolean; refetch: () => unknown };
type Props<T> = {
  columns: ListColumn<T>[];
  /** The result of a list hook, as it is. */
  query: Query<T>;
  rowKey: (row: T) => string | number;
  /** What to say when there is no row. */
  empty: string;
  onPage: (page: number) => void;
};

/** A list that is read, not edited: heading, rows, loading, failure, nothing found, and the way to other pages. */
export function ListTable<T>({ columns, query, rowKey, empty, onPage }: Props<T>) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, isPlaceholderData, refetch } = query;
  return (
    <>
      {error != null && (
        <Notice tone="error" action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('retry')}</Button>}>{errorText.message(error)}</Notice>
      )}
      {(data || error == null) && (
        <Card className="gap-0 py-0">
          <Table aria-busy={!data || isPlaceholderData} className={isPlaceholderData ? 'opacity-60' : undefined}>
            <TableHeader className="bg-sunken">
              <TableRow>
                {columns.map((c) => <TableHead key={c.key} scope="col" className="h-8 px-3 text-xs text-muted-foreground">{c.header}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.map((row) => (
                <TableRow key={rowKey(row)} data-testid={`row-${rowKey(row)}`}>
                  {columns.map((c) => <TableCell key={c.key} className={`px-3 ${c.className ?? ''}`}>{c.cell(row)}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!data && <Empty><EmptyDescription>{t('loading')}</EmptyDescription></Empty>}
          {data?.data.length === 0 && <Empty><EmptyDescription>{empty}</EmptyDescription></Empty>}
        </Card>
      )}
      {data?.meta && data.meta.total > 0 && <Pager meta={data.meta} onPage={onPage} />}
    </>
  );
}
