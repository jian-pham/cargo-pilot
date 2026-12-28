'use client';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type RefObject, useId } from 'react';
import { CargoDataGrid, type GridApi } from '@/common/grid/CargoDataGrid';
import { pressed, useKeys } from '@/common/shortcuts/registry';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import { useEditedLineColumns } from '../columns';
import { type EditedLine, MOST_LINES } from '../lines';
import { useEditedLines } from '../useEditedLines';
import { useWrongCells } from '../useWrongCells';

const ROW = 36;
const MOST_IN_SIGHT = 8;
// Always the same ones: the table makes its rows anew for others, and then undo no longer finds them.
const PLAIN_COLUMN = { sortable: false, filter: false, movable: false } as const;
const rowId = (line: EditedLine) => line.id;
/** A press leaves the keyboard in the table, which then knows the line that is meant. */
const keepFocus = { onMouseDown: (e: React.MouseEvent) => e.preventDefault() };

/** The editors keep their keys from the page, so the shortcut that saves is caught on its way in. */
function saveByShortcut(e: KeyboardEvent<HTMLDivElement>) {
  if (pressed(e.nativeEvent) !== useKeys.getState()['form.save']) return;
  e.preventDefault();
  e.stopPropagation();
  e.currentTarget.closest('form')?.requestSubmit();
}

/** The lines of a bill as a field of its form: they are saved with the bill, not by themselves. */
export function BillLines({ ref: grid, disabled }: { ref: RefObject<GridApi<EditedLine> | null>; disabled: boolean }) {
  const t = useTranslations('trialBill');
  const id = useId();
  const columns = useEditedLineColumns();
  const { rows, lines, invalid, tell, add, remove } = useEditedLines(grid);
  const { wrong, count } = useWrongCells(grid, lines, invalid);
  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={wrong.length || count ? `${id}-error` : undefined} className="
      grid min-w-0 gap-2
    " data-testid="field-lines" onKeyDownCapture={saveByShortcut}>
      <div className="flex flex-wrap items-center gap-2">
        <span id={`${id}-label`} className="mr-auto font-medium">{t('lines')}</span>
        <Button size="sm" variant="outline" data-testid="action-add-line" disabled={disabled || lines.length >= MOST_LINES} onClick={() => add(1, true)}><PlusIcon aria-hidden />{t('addLine')}</Button>
        <Button size="sm" variant="outline" data-testid="action-remove-line" disabled={disabled || lines.length === 0} {...keepFocus} onClick={remove}><Trash2Icon aria-hidden />{t('removeLine')}</Button>
      </div>
      <CargoDataGrid<EditedLine> ref={grid} columns={columns} rowData={rows} getRowId={rowId} editable={!disabled} rowHeight={ROW} headerHeight={ROW} headerMenu={false}
        height={ROW * (Math.min(Math.max(lines.length, 1), MOST_IN_SIGHT) + 1) + 2} defaultColumn={PLAIN_COLUMN} empty={t('noLines')} validationMode="highlight"
        // The grid drops pasted lines that do not fit, so there is room for all. Too many are said, not cut off.
        onBeforePaste={({ range, data }) => add(range.startRow + data.length - (grid.current?.getDisplayedRowCount() ?? 0), false)} onCellValuesChanged={tell} onHistoryChanged={tell} />
      {(wrong.length > 0 || count) && (
        <FieldError id={`${id}-error`}>
          {count && <span className="block">{count}</span>}
          {wrong.map(({ id, line, field, message }) => <span key={`${id} ${field}`} className="block">{t('wrongCell', { line: line + 1, field: t(field), message })}</span>)}
        </FieldError>
      )}
    </div>
  );
}
