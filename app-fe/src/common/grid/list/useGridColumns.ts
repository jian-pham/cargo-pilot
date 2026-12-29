import { useMemo, useState } from 'react';
import { useOurName } from '@/common/settings/ScreenNames';
import { useSetup } from '@/common/settings/setup';
import type { Settings } from '@/common/settings/types';
import type { ColumnDef } from '../CargoDataGrid';
import type { EditLook } from '../columnEdit';
import { gridColumnsOf, headingsOf } from './listColumns';
import type { ListColumn } from './listTypes';
import type { TableLine } from '../editing/tableDrafts';

type Options<T> = {
  columns: ListColumn<T>[];
  /** What is kept of the arrangement, once that is `ready`. */
  arrangement: Settings['columns'] | undefined;
  ready: boolean;
  drawsGrid: boolean;
  moves: boolean;
  canEdit: boolean;
  editorOf: (key: string, look: EditLook) => Partial<ColumnDef<TableLine<T>>>;
};

/**
 * The columns for the grid, which starts anew with every new array of them: it gets another one only when the headings change. For the
 * same reason they do not follow the arrangement that the user makes in the grid: it shows that one already. A grid that comes back
 * after nothing was found is a new one, and starts from what is kept by then.
 */
export function useGridColumns<T>({ columns, arrangement, ready, drawsGrid, moves, canEdit, editorOf }: Options<T>) {
  const ourName = useOurName();
  const headings = headingsOf(columns, ourName);
  const round = useSetup()?.round;
  const now = { headings, ready, drawsGrid, round, columns: arrangement };
  const [start, setStart] = useState(now);
  if (start.drawsGrid !== drawsGrid || start.headings !== headings || start.ready !== ready || start.round !== round) setStart(now);
  const gridColumns = useMemo(
    () => gridColumnsOf({ headings: start.headings, arrangement: start.columns ?? [], moves, editorOf: canEdit ? editorOf : undefined }),
    [start, moves, canEdit, editorOf],
  );
  /** Starts the grid anew with another arrangement. */
  const startWith = (next: Settings['columns']) => setStart({ ...now, columns: next });
  return { gridColumns, startWith };
}
