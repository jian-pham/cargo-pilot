'use client';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type MouseEvent, type ReactNode, type Ref, useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { CargoDataGrid, type GridApi } from '@/common/grid/CargoDataGrid';
import { pressed, useKeys } from '@/common/shortcuts/registry';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import { useGate } from './context';
import { useGridColumns, useLineColumns } from './lineColumns';
import { type Cells, type Line, type LineChoices, MOST_LINES, wrongLines } from './lines';
import { type FillIn, useFilling } from './useFilling';
import { useGateText } from './useGateText';
import { useLines, useWrongLines } from './useLines';

const ROW = 36;
const MOST_IN_SIGHT = 10;
/** Room for the scrollbar of a table that is wider than its place. */
const SCROLLBAR = 14;
// Always the same one: the table makes its rows anew for another, and then undo no longer finds them.
const PLAIN_COLUMN = { sortable: false, filter: false, movable: false } as const;
const rowId = (line: Line) => line.id;
/** A press leaves the keyboard in the table, which then knows the line that is meant. */
const keepFocus = { onMouseDown: (e: MouseEvent) => e.preventDefault() };

/** The editors keep their keys from the page, so the shortcut that saves is caught on its way in. It does what Save does: nothing while that is not there or rests. */
function saveByShortcut(e: KeyboardEvent<HTMLDivElement>) {
  if (pressed(e.nativeEvent) !== useKeys.getState()['form.save']) return;
  e.preventDefault();
  e.stopPropagation();
  const save = e.currentTarget.closest('form')?.querySelector<HTMLButtonElement>('button[type=submit]:enabled');
  save?.form?.requestSubmit(save);
}

/** The `validators` of a field that is a `LineTable`, with the same `choices`. */
export function useLineCheck(name: string, choices?: LineChoices) {
  const columns = useLineColumns(name);
  return { onSubmit: ({ value }: { value: Line[] }) => (value.length > MOST_LINES || wrongLines(value, columns, choices).length ? 'invalid' : undefined) };
}

/** What a button of the screen can do with a table, also with another one than its own. */
export type LineHandle = { /** As they stand in the cells now. */ lines: () => Line[]; ticked: () => Line[]; /** Below the others. */ add: (lines: Cells[]) => void };
/** The two buttons that every table has, for the line in which the screen puts its own. `rests`: nothing can be pressed now. */
export type OwnButtons = { add: ReactNode; remove: ReactNode; rests: boolean };

type Props = {
  name: string; disabled: boolean;
  /** What the columns offer. Keep it the same object. */
  choices?: LineChoices;
  fillIn?: FillIn;
  /** What a new line has, by the ones above it. */
  start?: (lines: Line[]) => Cells;
  /** All that stands beside the title, in the place of only Add and Remove. */
  buttons?: (own: OwnButtons) => ReactNode;
  /** A table with a fixed number of lines in sight. Without it the table grows with its lines. */
  inSight?: number;
  /** Lines can be ticked, for a button that does something with them. */
  ticks?: true;
  /** Null until the table is loaded. */
  handle?: Ref<LineHandle | null>;
};

/** One table of lines as a field of the form: they are saved with the record, not by themselves. Its columns are in `lines` of the gate. */
export function LineTable({ name, disabled, choices, fillIn, start, buttons, inSight, ticks, handle }: Props) {
  const t = useTranslations('gate');
  const { lines: tables, texts } = useGate();
  const all = tables[name]!;
  const text = useGateText(texts);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const grid = useRef<GridApi<Line>>(null);
  /** It is loaded after the page, and takes no line before that. */
  const [ready, setReady] = useState(false);
  const take = useCallback((api: GridApi<Line> | null) => { grid.current = api; setReady(api !== null); }, []);
  const shown = useLineColumns(name);
  const { rows, lines, invalid, tell, add, put, remove, linesNow } = useLines(grid, all, start);
  const { wrong, count } = useWrongLines(grid, { name, all, columns: shown, choices, lines, own: invalid });
  const { cover, coverPaste, fill } = useFilling(grid, { columns: all, shown, ticks, fillIn });
  const columns = useGridColumns(all, shown, text, choices);
  useImperativeHandle<LineHandle | null, LineHandle | null>(handle, () => (ready ? {
    lines: () => { grid.current?.stopEditing(); return linesNow(); },
    ticked: () => {
      grid.current?.stopEditing();
      const chosen = new Set(grid.current?.getSelectedRows().map((line) => line.id));
      return linesNow().filter((line) => chosen.has(line.id));
    },
    add: put,
  } : null));
  // What stands in an open cell is part of what is saved.
  useEffect(() => {
    const form = box.current?.closest('form');
    const close = () => { grid.current?.stopEditing(); };
    form?.addEventListener('submit', close, true);
    return () => form?.removeEventListener('submit', close, true);
  }, []);
  const own: OwnButtons = {
    add: <Button size="sm" variant="outline" data-testid={`action-add-${name}`} disabled={disabled || !ready || lines.length >= MOST_LINES} onClick={() => add(1, true)}><PlusIcon aria-hidden />{t(buttons ? 'add' : 'addLine')}</Button>,
    remove: <Button size="sm" variant="outline" data-testid={`action-remove-${name}`} disabled={disabled || lines.length === 0} {...keepFocus} onClick={remove}><Trash2Icon aria-hidden />{t(buttons ? 'remove' : 'removeLine')}</Button>,
    rests: disabled || !ready,
  };
  const Title = buttons ? 'h2' : 'span';
  const headings = shown.some(({ group }) => group) ? 2 : 1;
  const height = inSight ? ROW * (inSight + headings) + SCROLLBAR + 2 : ROW * (Math.min(Math.max(lines.length, 2), MOST_IN_SIGHT) + headings) + 2;
  return (
    <div ref={box} role="group" aria-labelledby={`${id}-label`} aria-describedby={wrong.length || count ? `${id}-error` : undefined} className="
      grid min-w-0 gap-2
    " data-testid={`field-${name}`} onKeyDownCapture={saveByShortcut}>
      <div className="flex flex-wrap items-center gap-2">
        <Title id={`${id}-label`} className={buttons ? 'mr-auto text-base font-semibold' : 'mr-auto font-medium'}>{text(name)}</Title>
        {buttons ? buttons(own) : <>{own.add}{own.remove}</>}
      </div>
      <CargoDataGrid<Line> ref={take} columns={columns} rowData={rows} getRowId={rowId} editable={!disabled} rowHeight={ROW} headerHeight={ROW} headerMenu={false}
        height={height} defaultColumn={PLAIN_COLUMN} empty={t('noLines')} validationMode="highlight" checkboxColumn={ticks}
        // The grid drops pasted lines that do not fit, so there is room for all. Too many are said, not cut off.
        onBeforePaste={({ range, data }) => {
          // It is asked where nothing can be pasted too.
          if (disabled) return;
          add(range.startRow + data.length - (grid.current?.getDisplayedRowCount() ?? 0), false);
          coverPaste(range, data);
        }}
        onBeforeFill={(event) => {
          // The cells are texts, and from a text that ends in a number the table counts on: 1450, 1451. Turned round, it copies.
          event.invert = true;
          cover(event.target);
        }}
        onBeforeCellValueChange={fill} onCellValuesChanged={tell} onHistoryChanged={tell} />
      {(wrong.length > 0 || count) && (
        <FieldError id={`${id}-error`}>
          {count && <span className="block">{count}</span>}
          {wrong.map(({ id: key, line, field, message }) => (
            <span key={`${key} ${field}`} className="block">{t('wrongCell', { line: line + 1, field: text(all.find((column) => column.field === field)?.text ?? field), message })}</span>
          ))}
        </FieldError>
      )}
    </div>
  );
}
