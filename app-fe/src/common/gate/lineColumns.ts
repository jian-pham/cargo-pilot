'use client';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { readAmount, showAmount } from '@/common/form/amount';
import { readDate, showDate } from '@/common/form/date';
import type { ColumnDef } from '@/common/grid/CargoDataGrid';
import { useOpts } from '@/common/logic/opts';
import { useGate } from './context';
import { causesOf, type Line, type LineChoices, type LineColumn, textOf } from './lines';

const NUMBER = { align: 'right', parser: readAmount, formatter: (value: unknown) => showAmount(textOf(value)) } as const;
// Without the `type` of a date: gridnova opens no cell of that type by typing a digit in it.
const DAY = { editor: 'date', align: 'center', parser: (text: string) => readDate(text) ?? text.trim(), formatter: (value: unknown) => showDate(textOf(value)) } as const;
const SEARCHED = { editor: 'code', formatter: textOf } as const;

/** The columns of a table that the options of the company leave. */
export function useLineColumns(name: string) {
  const opts = useOpts();
  const { lines } = useGate();
  return useMemo(() => lines[name]!.filter(({ field }) => opts.shows(field, 'grid')), [lines, name, opts]);
}

/**
 * How gridnova shows and edits them. Always the same array, because the table closes an open cell when it gets another: `choices` must stay the same object too. Those that are not
 * `shown` are in the table as hidden ones, so that it can write into them and take that back.
 */
export function useGridColumns(columns: LineColumn[], shown: LineColumn[], text: (name: string) => string, choices?: LineChoices) {
  // Days are typed as 23/12/2026 in both languages.
  const days = useLocale() === 'vi' ? 'vi' : 'en-GB';
  return useMemo(() => {
    const lookOf = ({ field, kind, search }: LineColumn): Partial<ColumnDef<Line>> => {
      const options = choices?.[field];
      if (kind === 'choice') return { type: 'select', options, ...(search ? SEARCHED : { editor: 'select', align: 'center' }) };
      if (kind === 'text') return options ? { editor: 'suggest', options } : {};
      return kind === 'day' ? { ...DAY, dateInput: { locale: days } } : NUMBER;
    };
    const made: ColumnDef<Line>[] = [];
    let heading: string | undefined;
    for (const column of shown) {
      const { field, most, width, group, worked } = column;
      const one: ColumnDef<Line> = {
        field, header: text(column.text ?? field), ...(width ? { width } : { flex: 1, minWidth: 140 }), ...lookOf(column), ...(most && { rules: [{ type: 'maxLength', value: most }] }),
        ...(worked && { editable: false }), dependsOn: causesOf(column, columns),
      };
      if (group && group === heading) made.at(-1)!.children!.push(one);
      else made.push(group ? { header: text(group), children: [one] } : one);
      heading = group;
    }
    // With a `colId` the options do not take them out (`CargoDataGrid`). Under no heading, which would be drawn over nothing.
    return [...made, ...columns.filter((column) => !shown.includes(column)).map(({ field }): ColumnDef<Line> => ({ colId: field, field, hidden: true }))];
  }, [columns, shown, text, choices, days]);
}
