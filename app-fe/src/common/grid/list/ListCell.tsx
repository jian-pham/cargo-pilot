import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';
import type { ListColumn } from './listTypes';
import type { TableLine as Line } from '../editing/tableDrafts';
import type { TableEditing } from '../tableEditing';

/** The columns as they are now. The grid keeps its own cells, so what a cell shows besides its row comes through here. */
export type Shared<T> = {
  columns: ListColumn<T>[]; keyOf: (line: Line<T>) => string | number; drawn: (id: string | number, height: number) => void; isOpen?: (row: T) => boolean;
  shownTyped: (key: string, line: Line<T>, cell: (row: T) => ReactNode) => ReactNode | undefined;
  /** For a table that is saved as a whole: whether the row waits, and what the backend said about this cell. */
  waits: (line: Line<T>) => ReturnType<TableEditing<T>['stateOf']>; refusal: (line: Line<T>, column: string) => string | undefined;
  isEdited: (column: string, line: Line<T>) => boolean;
  /** The column that the company sets up now. */
  chosen?: string | null;
};
const SharedContext = createContext<Shared<never> | null>(null);

/** Around the grid of a list, whose cells ask it. */
export const ListCells = <T,>({ shared, children }: { shared: Shared<T>; children: ReactNode }) => <SharedContext value={shared as unknown as Shared<never>}>{children}</SharedContext>;

export function ListCell({ name, line }: { name: string; line: Line<unknown> }) {
  const { columns, keyOf, drawn, isOpen, shownTyped, waits, refusal, isEdited, chosen } = useContext(SharedContext)! as unknown as Shared<unknown>;
  const column = columns.find(({ key }) => key === name);
  const wrap = column?.wrap;
  const key = keyOf(line);
  const text = useRef<HTMLSpanElement>(null);
  const typed = line.typed[name];
  useEffect(() => { if (wrap) drawn(key, text.current!.offsetHeight); }, [wrap, drawn, key, line, typed]);
  const content = column && (shownTyped(name, line, column.cell) ?? (line.isNew && !column.onNew ? null : column.cell(line.row)));
  const refused = refusal(line, name);
  // The grid draws the row itself, so its cells say that the record is open, or not saved yet (grid.css).
  return <span ref={text} data-draft={waits(line)} data-edited={isEdited(name, line) || undefined} data-refused={refused !== undefined || undefined} title={refused} data-chosen={name === chosen || undefined} data-open={(!line.isNew && isOpen?.(line.row)) || undefined} className={wrap ? `
    block py-2 whitespace-normal
  ` : `block truncate`}>{content}</span>;
}
