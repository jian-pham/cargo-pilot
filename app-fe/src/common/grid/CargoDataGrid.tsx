'use client';
import type { Grid as GridApi, GridNovaProps, ReactColumnDef } from 'gridnova-react';
import { useLocale } from 'next-intl';
import dynamic from 'next/dynamic';
import type { ReactElement, Ref } from 'react';
import { cn } from 'cn';
import { Loading } from '@/common/components/feedback/Loading';
import { useOptColumns } from '@/common/logic/opts';

export type { GridApi, ReactColumnDef as ColumnDef };

/** Options of gridnova, except the look and the language: those follow the application. */
type CargoDataGridProps<T> = Omit<GridNovaProps<T>, 'className' | 'style' | 'theme' | 'locale' | 'localeText'> & {
  ref?: Ref<GridApi<T>>;
  /** The grid scrolls inside a box, so the box needs a height: `h-96` unless given here. */
  className?: string;
  /** In pixels, when it depends on the rows. */
  height?: number;
  /** What to say while there is no row, instead of the grid's own words. */
  empty?: string;
};

type Loaded = <T>(props: Omit<CargoDataGridProps<T>, 'className' | 'height'> & { locale: string }) => ReactElement;

// Loaded when a grid is first drawn, never on the server. Only Vietnamese needs texts: gridnova's own are English.
// Stands where the grid will be, and looks like one that loads: a band for the headings, the line below it, and the sign.
const loading = () => (
  <div aria-busy="true" className="flex h-full flex-col overflow-hidden rounded-md border border-border">
    <div className="h-9 shrink-0 bg-sunken" />
    <div className="cp-loading-bar shrink-0" />
    <div className="min-h-0 flex-1 overflow-hidden"><Loading /></div>
  </div>
);
const English = dynamic(() => import('./gridnova/Grid').then((m) => m.Grid), { ssr: false, loading }) as unknown as Loaded;
const Vietnamese = dynamic(
  async () => {
    const [{ Grid }, { vi }] = await Promise.all([import('./gridnova/Grid'), import('gridnova/locales/vi')]);
    return function VietnameseGrid(props) { return <Grid {...props} localeText={vi} />; } as typeof Grid;
  },
  { ssr: false, loading },
) as unknown as Loaded;

// Those of a CargoListGrid have a `colId` and were looked at there.
const nameOf = ({ colId, field }: { colId?: string; field?: unknown }) => (colId === undefined && typeof field === 'string' ? field : undefined);

/**
 * The table for data that is sorted, edited or totalled. Keep `columns` and `rowData` stable: a new array replaces them. The same for
 * `getRowId` and `defaultColumn`: with new ones the grid makes its rows anew, and undo and marked cells are lost.
 * Editing writes into the row objects, so give an editable grid copies, never the objects of the query cache.
 */
export function CargoDataGrid<T>({ className, height, columns, ...props }: CargoDataGridProps<T>) {
  const locale = useLocale();
  const Localized = locale === 'vi' ? Vietnamese : English;
  return (
    <div className={cn('h-96', className)} style={{ height }}>
      <Localized<T> {...props} columns={useOptColumns(columns, nameOf)} locale={locale} />
    </div>
  );
}
