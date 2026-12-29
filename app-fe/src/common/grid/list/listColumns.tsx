import type { ColumnChoice, Settings } from '@/common/settings/types';
import type { ColumnDef } from '../CargoDataGrid';
import { type EditLook, lookOf } from '../columnEdit';
import { ListCell } from './ListCell';
import type { ListColumn } from './listTypes';
import type { TableLine } from '../editing/tableDrafts';

/** In pixels, the most that the backend keeps. */
const WIDEST = 2000;

/** What the grid must know of a column when it is made. */
type Heading = Pick<ListColumn<never>, 'key' | 'header' | 'width' | 'minWidth' | 'align'> & { look?: EditLook; tip?: string };

/** As a text, so that it is the same one as long as nothing in it changes. `ourName` finds our name of a column that the company renamed. */
export const headingsOf = <T,>(columns: ListColumn<T>[], ourName: (key: string) => string | undefined) =>
  JSON.stringify(columns.map(({ key, header, width, minWidth, align, edit }): Heading => ({ key, header, tip: ourName(key), width, minWidth, align, look: edit && lookOf(edit) })));

/** As somebody arranged them. A column that the arrangement does not know stands at the end. */
function arranged<T extends { key: string; width?: number }>(columns: T[], by: ColumnChoice[]) {
  const place = (key: string) => { const at = by.findIndex(({ name }) => name === key); return at < 0 ? by.length : at; };
  return columns.toSorted((a, b) => place(a.key) - place(b.key)).map((column) => {
    const { width, hidden = false } = by.find(({ name }) => name === column.key) ?? {};
    return { ...column, width: width ?? column.width, hidden };
  });
}

type Options<T> = {
  headings: string;
  arrangement: ColumnChoice[];
  /** The rows can be dragged, by a handle in the first column. */
  moves: boolean;
  /** Undefined for a list to read. */
  editorOf?: (key: string, look: EditLook) => Partial<ColumnDef<TableLine<T>>>;
};

export const gridColumnsOf = <T,>({ headings, arrangement, moves, editorOf }: Options<T>) =>
  arranged(JSON.parse(headings) as Heading[], arrangement).map(({ key, header, width, minWidth = 100, align, hidden, look, tip }, i): ColumnDef<TableLine<T>> => ({
    colId: key,
    header,
    headerTooltip: tip,
    hidden,
    rowDrag: moves && i === 0,
    ...(width ? { width } : { flex: 1, minWidth }),
    ...(align && { align }),
    ...(look && editorOf?.(key, look)),
    renderer: ({ row: line }) => <ListCell name={key} line={line} />,
  }));

/** How the grid shows its columns now, to be kept. Only a column that was made wider or narrower (`sized`) has a new width: the others share the room. */
export function shownArrangement(held: { colId: string; width?: number; hidden?: boolean }[], before: Settings['columns'], sized?: string): ColumnChoice[] {
  const widths = new Map(before.map(({ name, width }) => [name, width]));
  return held.map(({ colId, width, hidden = false }) => ({ name: colId, hidden, width: colId === sized && width ? Math.min(Math.round(width), WIDEST) : widths.get(colId) ?? null }));
}
