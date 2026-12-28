'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/Notice';
import { StatusLabel } from '@/common/components/StatusLabel';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { CellSwitch } from '@/common/grid/CellSwitch';
import { cargoColumns } from '@/common/grid/columns';
import type { RowActions } from '@/common/grid/rowActions';
import { TableButtons } from '@/common/grid/TableButtons';
import type { TableEditing } from '@/common/grid/tableEditing';
import { useLanguages } from '@/common/languages/hooks';
import { NAME_LENGTH, namesEdit, namesLine } from '@/common/menu/names';
import { useListChoices } from '../hooks';
import type { ChoiceList, ListChoice } from '../types';

/** The table shows everything about a choice, so its menu has no "Detail": only what the table itself adds, such as Delete. */
const ACTIONS: RowActions<ListChoice> = { of: () => [] };
/** The largest number that the backend keeps. */
const MOST = 2 ** 31 - 1;
const STEP = 10;

type Props = { list: ChoiceList; table: TableEditing<ListChoice>; canWrite: boolean };

/** The choices of one list, edited cell by cell and saved as a whole (ADR 0030). */
export function ChoiceTable({ list, table, canWrite }: Props) {
  const t = useTranslations('choiceList');
  const common = useTranslations('common');
  const languages = useLanguages();
  const query = useListChoices(list.code);
  const rows = query.data?.data;
  const add = () => {
    const last = Math.max(0, ...[...(rows ?? []), ...table.waiting.map(({ row }) => row)].map(({ sortOrder }) => sortOrder));
    // It has no record yet, so its number is below zero.
    table.addRow((n) => ({ id: -n, code: '', name: '', names: {}, sortOrder: Math.min(last + STEP, MOST), active: true, product: false, remark: null, version: 0 }));
  };
  const wrongCode = (code: string) => (!/^[A-Z0-9-]+$/.test(code) ? 'Pattern' : rows?.some((one) => one.code === code) ? 'codeUsed' : undefined);
  const make = cargoColumns<ListChoice>(t);
  const columns: ListColumn<ListChoice>[] = [
    make.record('code', { width: 150, edit: { required: true, most: 20, upperCase: true, when: (_, isNew) => isNew, check: wrongCode } }),
    make.text('name', { header: common('name'), edit: { required: true, most: NAME_LENGTH } }),
    { key: 'names', header: common('otherNames'), cell: ({ names }) => namesLine(names), edit: namesEdit<ListChoice>(languages, common('language'), ({ names }) => names, (one, names) => ({ ...one, names })) },
    {
      key: 'sortOrder', header: t('sortOrder'), width: 90, onNew: true, cell: ({ sortOrder }) => sortOrder,
      edit: { number: true, required: true, value: ({ sortOrder }) => String(sortOrder), put: (one, value) => ({ ...one, sortOrder: Number(value) }), check: (value) => (Number(value) <= MOST ? undefined : 'invalid') },
    },
    {
      key: 'active', header: t('active'), width: 90, onNew: true,
      cell: ({ code, active }) => <CellSwitch checked={active} disabled={!canWrite || table.sending} aria-label={t('activeOf', { code })} data-testid={`active-${code}`} />,
      edit: { toggle: true, value: ({ active }) => String(active), put: (one, value) => ({ ...one, active: value === 'true' }) },
    },
    make.text('remark', { edit: { most: 200 } }),
    { key: 'product', header: t('from'), width: 110, onNew: true, cell: ({ product }) => <StatusLabel tone={product ? 'neutral' : 'info'}>{t(product ? 'product' : 'own')}</StatusLabel> },
  ];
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
