'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { showDate } from '@/common/form/date';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { showAmount } from '@/common/form/amount';
import { useLineColumns, useVatLineColumns } from '../columns';
import type { Bill } from '../types';

/** Lines that came with the record. */
const loaded = <T,>(rows: T[]) => ({ data: { data: rows.map((row, id) => ({ ...row, id })), meta: null }, error: null, isPlaceholderData: false, refetch: () => {} });

/** A saved bill to read, with what the backend worked out for it. */
export function BillFacts({ bill }: { bill: Bill }) {
  const t = useTranslations('trialBill');
  return (
    <>
      <DetailList items={[
        { label: t('billDate'), value: showDate(bill.billDate) },
        { label: t('departureDate'), value: bill.departureDate && showDate(bill.departureDate) },
        { label: t('currency'), value: bill.currency },
        { label: t('rate'), value: `${showAmount(bill.rate)} · ${showDate(bill.rateDate)} (${t(`rateDates.${bill.rateDateFrom}`)})` },
      ]} />
      <h3 className="font-semibold">{t('lines')}</h3>
      <CargoListGrid columns={useLineColumns()} rowKey={({ id }) => id} empty={t('noLines')} query={loaded(bill.lines)} />
      <h3 className="font-semibold">{t('vatLines')}</h3>
      <p className="text-muted-foreground">{t(`vatWays.${bill.vatWay}`)}</p>
      <CargoListGrid columns={useVatLineColumns()} rowKey={({ id }) => id} empty={t('noVat')} query={loaded(bill.vatLines)} />
      <DetailList items={[
        { label: t('net'), value: `${showAmount(bill.net)} ${bill.currency}` },
        { label: t('vat'), value: `${showAmount(bill.vat)} ${bill.currency}` },
        { label: t('total'), value: `${showAmount(bill.total)} ${bill.currency}` },
        { label: t('localTotal'), value: `${showAmount(bill.localTotal)} ${bill.localCurrency}` },
      ]} />
    </>
  );
}
