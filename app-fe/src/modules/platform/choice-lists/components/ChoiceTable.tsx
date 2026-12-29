'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/rowActions';
import { TableButtons } from '@/common/grid/TableButtons';
import type { TableEditing } from '@/common/grid/tableEditing';
import { MOST, useChoiceColumns } from '../columns';
import { useListChoices } from '../hooks';
import type { ChoiceList, ListChoice } from '../types';

/** The table shows everything about a choice, so its menu has no "Detail": only what the table itself adds, such as Delete. */
const ACTIONS: RowActions<ListChoice> = { of: () => [] };
const STEP = 10;

type Props = { list: ChoiceList; table: TableEditing<ListChoice>; canWrite: boolean };

/** The choices of one list, edited cell by cell and saved as a whole (ADR 0030). */
export function ChoiceTable({ list, table, canWrite }: Props) {
  const t = useTranslations('choiceList');
  const query = useListChoices(list.code);
  const rows = query.data?.data;
  const columns = useChoiceColumns(rows, canWrite && !table.sending);
  const add = () => {
    const last = Math.max(0, ...[...(rows ?? []), ...table.waiting.map(({ row }) => row)].map(({ sortOrder }) => sortOrder));
    // It has no record yet, so its number is below zero.
    table.addRow((n) => ({ id: -n, code: '', name: '', names: {}, sortOrder: Math.min(last + STEP, MOST), active: true, product: false, remark: null, version: 0 }));
  };
  const fixed = list.kind === 'FIXED';
  return (
    <section aria-label={list.name} className="grid w-full min-w-0 flex-1 gap-4">
      <div className="flex flex-wrap items-start gap-2">
        <div className="mr-auto">
          <h2 className="text-base font-semibold">{list.name}</h2>
          <p className="text-muted-foreground">{t('usedOn', { screens: list.screens.join(', ') })}</p>
        </div>
        {canWrite && <TableButtons table={table} rows={rows} add={fixed ? undefined : { run: add, disabled: !rows }} />}
      </div>
      {!canWrite && <Notice tone="info">{t('readOnly')}</Notice>}
      {canWrite && fixed && <Notice tone="info">{t('fixedText')}</Notice>}
      <CargoListGrid columns={columns} query={query} rowKey={({ id }) => id} actions={canWrite ? ACTIONS : undefined} table={canWrite ? table : undefined} empty={t('empty')} />
    </section>
  );
}
