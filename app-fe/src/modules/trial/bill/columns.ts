import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { showDate } from '@/common/form/date';
import type { ColumnDef } from '@/common/grid/CargoDataGrid';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { cargoColumns } from '@/common/grid/columns';
import { readAmount, showAmount } from './amount';
import type { EditedLine } from './lines';
import type { Bill, BillLine, VatLine } from './types';

export function useBillColumns(): ListColumn<Bill>[] {
  const t = useTranslations('trialBill');
  const make = cargoColumns<Bill>(t);
  return [
    make.record('number'),
    { key: 'customerId', header: t('customerId'), cell: (bill) => bill.customerName },
    { key: 'billDate', header: t('billDate'), cell: (bill) => showDate(bill.billDate) },
    { key: 'total', header: t('total'), align: 'right', cell: (bill) => `${showAmount(bill.total)} ${bill.currency}` },
    { key: 'localTotal', header: t('localTotal'), align: 'right', cell: (bill) => `${showAmount(bill.localTotal)} ${bill.localCurrency}` },
    { key: 'vatWay', header: t('vatWay'), cell: (bill) => t(`vatWays.${bill.vatWay}`) },
  ];
}

const percent = (value: string | null) => (value === null ? '–' : `${value}%`);

/** The lines of a saved bill, to read. */
export function useLineColumns(): ListColumn<BillLine & { id: number }>[] {
  const t = useTranslations('trialBill');
  return [
    { key: 'description', header: t('description'), cell: (line) => line.description },
    { key: 'amount', header: t('amount'), align: 'right', cell: (line) => showAmount(line.amount) },
    { key: 'vatPercent', header: t('vatPercent'), align: 'right', cell: (line) => percent(line.vatPercent) },
  ];
}

export function useVatLineColumns(): ListColumn<VatLine & { id: number }>[] {
  const t = useTranslations('trialBill');
  return [
    { key: 'percent', header: t('vatPercent'), cell: (line) => percent(line.percent) },
    { key: 'base', header: t('base'), align: 'right', cell: (line) => (line.base === null ? '–' : showAmount(line.base)) },
    { key: 'amount', header: t('vat'), align: 'right', cell: (line) => showAmount(line.amount) },
  ];
}

/** The lines in the form. Always the same array, because the table closes an open cell when it gets another. */
export function useEditedLineColumns() {
  const t = useTranslations('trialBill');
  return useMemo<ColumnDef<EditedLine>[]>(() => {
    const money = { align: 'right', parser: readAmount, formatter: ({ value }: { value: unknown }) => showAmount(String(value ?? '')) } as const;
    return [
      { field: 'description', header: t('description'), flex: 1, minWidth: 140, rules: [{ type: 'maxLength', value: 200 }] },
      { field: 'amount', header: t('amount'), width: 130, ...money },
      { field: 'vatPercent', header: t('vatPercent'), width: 90, ...money },
    ];
  }, [t]);
}
