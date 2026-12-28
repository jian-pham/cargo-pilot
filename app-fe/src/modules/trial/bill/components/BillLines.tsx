'use client';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type RefObject, useContext, useEffect, useId, useMemo, useState } from 'react';
import { RefusalContext, useFieldContext } from '@/common/form/context';
import { type ColumnDef, CargoDataGrid, type GridApi } from '@/common/grid/CargoDataGrid';
import { pressed, useKeys } from '@/common/shortcuts/registry';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import { readAmount, showAmount } from '../amount';
import { type EditedLine, emptyLine, MOST_LINES, refusedLines, wrongLines } from '../lines';

const ROW = 36;
const MOST_IN_SIGHT = 8;
// Always the same ones: the table makes its rows anew for others, and then undo no longer finds them.
const PLAIN_COLUMN = { sortable: false, filter: false, movable: false } as const;
const rowId = (line: EditedLine) => line.id;
/** A press leaves the keyboard in the table, which then knows the line that is meant. */
const keepFocus = { onMouseDown: (e: React.MouseEvent) => e.preventDefault() };

/** The lines of a bill as a field of its form: they are saved with the bill, not by themselves. */
export function BillLines({ ref: grid, disabled }: { ref: RefObject<GridApi<EditedLine> | null>; disabled: boolean }) {
  const t = useTranslations('trialBill');
  const fieldErrors = useTranslations('fieldErrors');
  const field = useFieldContext<EditedLine[]>();
  const refusal = useContext(RefusalContext);
  const id = useId();
  const lines = field.state.value;
  // The table writes into its rows, so it gets copies.
  const [rows] = useState(() => lines.map((line) => ({ ...line })));
  const columns = useMemo<ColumnDef<EditedLine>[]>(() => {
    const money = { align: 'right', parser: readAmount, formatter: ({ value }: { value: unknown }) => showAmount(String(value ?? '')) } as const;
    return [
      { field: 'description', header: t('description'), flex: 1, minWidth: 140, rules: [{ type: 'maxLength', value: 200 }] },
      { field: 'amount', header: t('amount'), width: 130, ...money },
      { field: 'vatPercent', header: t('vatPercent'), width: 90, ...money },
    ];
  }, [t]);
  /** Also after each undo and redo, which can take a whole line away or bring it back. */
  const tell = () => {
    const now = (grid.current?.getRowData() ?? []).map(({ id, description, amount, vatPercent }) => (
      { id, description: String(description ?? ''), amount: String(amount ?? ''), vatPercent: String(vatPercent ?? '') }));
    if (JSON.stringify(now) !== JSON.stringify(field.state.value)) field.handleChange(now);
  };
  const add = (count: number, focus: boolean) => {
    if (count <= 0) return;
    grid.current?.addRows(Array.from({ length: count }, emptyLine), { index: -1, focus: false });
    // The button had the keyboard. Now typing starts the new line.
    if (focus) grid.current?.setFocusedCell(grid.current.getDisplayedRowCount() - 1, 'description');
    tell();
  };
  const remove = () => {
    const at = grid.current?.getFocusedCell()?.rowIndex;
    const line = at === undefined ? undefined : grid.current?.getDisplayedRows()[at];
    if (!line) return;
    grid.current?.deleteRows([line]);
    // Otherwise a line that was saved before stays, struck through.
    grid.current?.commitChanges();
    tell();
  };

  const own = field.state.meta.errors.length > 0;
  // The backend counts the lines as they were sent. What was removed or corrected since is not wrong any more.
  const [sent, setSent] = useState({ refusal, lines });
  if (sent.refusal !== refusal) setSent({ refusal, lines });
  const wrong = useMemo(() => {
    if (own) return wrongLines(lines).map((one) => ({ ...one, id: lines[one.line]!.id, message: fieldErrors(one.code ?? 'invalid') }));
    return refusedLines(sent.refusal).flatMap(({ line, field, message = '' }) => {
      const was = sent.lines[line];
      const at = lines.findIndex(({ id }) => id === was?.id);
      return was && at >= 0 && lines[at]![field] === was[field] ? [{ line: at, field, id: was.id, message }] : [];
    });
  }, [own, lines, sent, fieldErrors]);
  const count = !own ? null : lines.length === 0 ? t('noLines') : lines.length > MOST_LINES ? t('tooMany', { most: MOST_LINES }) : null;
  useEffect(() => {
    if (wrong.length) grid.current?.showErrors(wrong.map(({ id, field, message }) => ({ rowId: String(id), colId: field, message })), { focus: false });
  }, [wrong, grid]);

  /** The editors keep their keys from the page, so the shortcut that saves is caught on its way in. */
  const onKeyDownCapture = (e: KeyboardEvent<HTMLDivElement>) => {
    if (pressed(e.nativeEvent) !== useKeys.getState()['form.save']) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.closest('form')?.requestSubmit();
  };
  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={wrong.length || count ? `${id}-error` : undefined} className="
      grid min-w-0 gap-2
    " data-testid="field-lines" onKeyDownCapture={onKeyDownCapture}>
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
