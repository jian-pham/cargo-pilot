import type { ReactNode } from 'react';
import type { Envelope } from '@/common/api/types';
import type { Paging } from '@/common/navigation/address';
import type { ColumnEdit } from '../columnEdit';
import type { RowActions } from '../rowActions';
import type { TableEditing } from '../tableEditing';

export type ListColumn<T> = { key: string; header: string; cell: (row: T) => ReactNode; width?: number;
  /** For a column without `width`: when there is less room, the list scrolls sideways. */
  minWidth?: number;
  /** For amounts of money, so that their digits stand below each other. */
  align?: 'right';
  /** Long text goes on to more lines and makes its row higher, instead of being cut off. */
  wrap?: true;
  /** For a list with `table`: how the column is edited. */
  edit?: ColumnEdit<T>;
  /** Also drawn in a new row before something was typed there, because it has a value already. */
  onNew?: true;
};
type Query<T> = { data?: Envelope<T[]>; error: unknown; isPlaceholderData: boolean; refetch: () => unknown };
export type ListProps<T> = {
  columns: ListColumn<T>[];
  /** The result of a list hook, as it is. */
  query: Query<T>;
  rowKey: (row: T) => string | number;
  /** What to say when there is no row. */
  empty: string;
  /** The menu of a right click on a row, the only way to its record. A click only chooses the row, a double click opens no record. */
  actions?: RowActions<T>;
  /** Its cells are edited, and the changes saved together (ADR 0030). The columns say with `edit` which. */
  table?: TableEditing<T>;
  /** `false` takes away the small square that copies a cell into the ones next to it, for a table where no two rows share a value. */
  fillHandle?: false;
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
