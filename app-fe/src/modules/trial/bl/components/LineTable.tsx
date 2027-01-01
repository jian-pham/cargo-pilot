'use client';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type MouseEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CargoDataGrid, type ColumnDef, type GridApi } from '@/common/grid/CargoDataGrid';
import { useOpts } from '@/common/logic/opts';
import { pressed, useKeys } from '@/common/shortcuts/registry';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import { readAmount, showAmount } from '../../bill/amount';
import { type Line, LINE_COLUMNS, type LineTableName, MOST_LINES, textOf } from '../lines';
import { useLines, useWrongLines } from '../useLines';

const ROW = 36;
const MOST_IN_SIGHT = 10;
// Always the same ones: the table makes its rows anew for others, and then undo no longer finds them.
const PLAIN_COLUMN = { sortable: false, filter: false, movable: false } as const;
const NUMBER = { align: 'right', parser: readAmount, formatter: (value: unknown) => showAmount(textOf(value)) } as const;
const rowId = (line: Line) => line.id;
/** A press leaves the keyboard in the table, which then knows the line that is meant. */
const keepFocus = { onMouseDown: (e: MouseEvent) => e.preventDefault() };

/** The editors keep their keys from the page, so the shortcut that saves is caught on its way in. */
function saveByShortcut(e: KeyboardEvent<HTMLDivElement>) {
  if (pressed(e.nativeEvent) !== useKeys.getState()['form.save']) return;
  e.preventDefault();
  e.stopPropagation();
  e.currentTarget.closest('form')?.requestSubmit();
}

/** The columns of a table that the options of the company leave. */
export function useLineColumns(name: LineTableName) {
  const opts = useOpts();
  return useMemo(() => LINE_COLUMNS[name].filter(({ field }) => opts.shows(field, 'grid')), [name, opts]);
}

/** One table of lines as a field of the form: they are saved with the bill of lading, not by themselves. */
export function LineTable({ name, disabled }: { name: LineTableName; disabled: boolean }) {
  const t = useTranslations('demoBl');
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const grid = useRef<GridApi<Line>>(null);
  /** It is loaded after the page, and takes no line before that. */
  const [ready, setReady] = useState(false);
  const take = useCallback((api: GridApi<Line> | null) => { grid.current = api; setReady(api !== null); }, []);
  const shown = useLineColumns(name);
  const { rows, lines, invalid, tell, add, remove } = useLines(grid, LINE_COLUMNS[name]);
  const { wrong, count } = useWrongLines(grid, name, shown, lines, invalid);
  // Always the same array, because the table closes an open cell when it gets another.
  const columns = useMemo<ColumnDef<Line>[]>(() => LINE_COLUMNS[name].map(({ field, kind, most, width }) => ({
    field, header: t(field as 'number'), ...(width ? { width } : { flex: 1, minWidth: 140 }), ...(kind !== 'text' && NUMBER), ...(most && { rules: [{ type: 'maxLength', value: most }] }),
  })), [name, t]);
  // What stands in an open cell is part of what is saved.
  useEffect(() => {
    const form = box.current?.closest('form');
    const close = () => { grid.current?.stopEditing(); };
    form?.addEventListener('submit', close, true);
    return () => form?.removeEventListener('submit', close, true);
  }, []);
  return (
    <div ref={box} role="group" aria-labelledby={`${id}-label`} aria-describedby={wrong.length || count ? `${id}-error` : undefined} className="
      grid min-w-0 gap-2
    " data-testid={`field-${name}`} onKeyDownCapture={saveByShortcut}>
      <div className="flex flex-wrap items-center gap-2">
        <span id={`${id}-label`} className="mr-auto font-medium">{t(name)}</span>
        <Button size="sm" variant="outline" data-testid={`action-add-${name}`} disabled={disabled || !ready || lines.length >= MOST_LINES} onClick={() => add(1, true)}><PlusIcon aria-hidden />{t('addLine')}</Button>
        <Button size="sm" variant="outline" data-testid={`action-remove-${name}`} disabled={disabled || lines.length === 0} {...keepFocus} onClick={remove}><Trash2Icon aria-hidden />{t('removeLine')}</Button>
      </div>
      <CargoDataGrid<Line> ref={take} columns={columns} rowData={rows} getRowId={rowId} editable={!disabled} rowHeight={ROW} headerHeight={ROW} headerMenu={false}
        height={ROW * (Math.min(Math.max(lines.length, 2), MOST_IN_SIGHT) + 1) + 2} defaultColumn={PLAIN_COLUMN} empty={t('noLines')} validationMode="highlight"
        // The grid drops pasted lines that do not fit, so there is room for all. Too many are said, not cut off.
        onBeforePaste={({ range, data }) => add(range.startRow + data.length - (grid.current?.getDisplayedRowCount() ?? 0), false)} onCellValuesChanged={tell} onHistoryChanged={tell} />
      {(wrong.length > 0 || count) && (
        <FieldError id={`${id}-error`}>
          {count && <span className="block">{count}</span>}
          {wrong.map(({ id: key, line, field, message }) => <span key={`${key} ${field}`} className="block">{t('wrongCell', { line: line + 1, field: t(field as 'number'), message })}</span>)}
        </FieldError>
      )}
    </div>
  );
}
