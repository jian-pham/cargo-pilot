'use client';
import { useTranslations } from 'next-intl';
import { PageButtons } from '@/common/buttons/PageButtons';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { RecordFailure } from '@/common/components/StatePage';
import { showDate } from '@/common/form/date';
import { useEditing } from '@/common/form/useEditing';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { ScreenProps } from '@/common/navigation/page';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { RecordHistory } from '@/modules/platform/api';
import { showAmount } from '../amount';
import { BillForm } from './BillForm';
import { useBill, useBillStart } from '../hooks';
import type { Bill, BillLine, VatLine } from '../types';

type Props = { panel: PanelState } & Pick<ScreenProps, 'can' | 'buttons'>;

export function BillPanel({ panel, can, buttons }: Props) {
  const t = useTranslations();
  const { data, error, refetch } = useBill(panel.id);
  const form = useEditing(refetch);
  const canWrite = can('trial-bill:write');
  if (panel.id === 'new') return <RecordPanel panel={panel} title={t('trialBill.newTitle')}><NewBill canWrite={canWrite} onSaved={({ id }) => { panel.saved(id); form.done(); }} /></RecordPanel>;
  const bill = data?.data;
  if (!bill) return <RecordPanel panel={panel} title={t('trialBill.one')}>{error ? <RecordFailure error={error} onRetry={refetch} /> : <Loading />}</RecordPanel>;
  return (
    <RecordPanel panel={panel} title={bill.number} failure={error} note={bill.customerName ?? undefined} onEdit={canWrite && !form.editing ? form.edit : undefined}
      views={[{ key: 'history', name: t('history.title'), content: <RecordHistory path={`/trial-bills/${bill.id}/history`} /> }]}>
      {form.editing
        ? <BillForm key={form.round} bill={bill} start={bill} canWrite={canWrite} onReload={form.reload} onCancel={form.cancel} onSaved={form.done} />
        : (
          <>
            {form.saved && <Notice tone="success">{t('common.saved')}</Notice>}
            <Facts bill={bill} />
            <PageButtons place="PANEL" buttons={buttons} record={bill} />
          </>
        )}
    </RecordPanel>
  );
}

function NewBill({ canWrite, onSaved }: { canWrite: boolean; onSaved: (bill: Bill) => void }) {
  const { data, error, refetch } = useBillStart();
  if (!data) return error ? <RecordFailure error={error} onRetry={refetch} /> : <Loading />;
  return <BillForm bill={null} start={data.data} canWrite={canWrite} onSaved={onSaved} />;
}

/** Lines that came with the record. */
const loaded = <T,>(rows: T[]) => ({ data: { data: rows.map((row, id) => ({ ...row, id })), meta: null }, error: null, isPlaceholderData: false, refetch: () => {} });

function Facts({ bill }: { bill: Bill }) {
  const t = useTranslations('trialBill');
  const percent = (value: string | null) => (value === null ? '–' : `${value}%`);
  const lines: ListColumn<BillLine & { id: number }>[] = [
    { key: 'description', header: t('description'), cell: (line) => line.description },
    { key: 'amount', header: t('amount'), align: 'right', cell: (line) => showAmount(line.amount) },
    { key: 'vatPercent', header: t('vatPercent'), align: 'right', cell: (line) => percent(line.vatPercent) },
  ];
  const vatLines: ListColumn<VatLine & { id: number }>[] = [
    { key: 'percent', header: t('vatPercent'), cell: (line) => percent(line.percent) },
    { key: 'base', header: t('base'), align: 'right', cell: (line) => (line.base === null ? '–' : showAmount(line.base)) },
    { key: 'amount', header: t('vat'), align: 'right', cell: (line) => showAmount(line.amount) },
  ];
  return (
    <>
      <DetailList items={[
        { label: t('billDate'), value: showDate(bill.billDate) },
        { label: t('departureDate'), value: bill.departureDate && showDate(bill.departureDate) },
        { label: t('currency'), value: bill.currency },
        { label: t('rate'), value: `${showAmount(bill.rate)} · ${showDate(bill.rateDate)} (${t(`rateDates.${bill.rateDateFrom}`)})` },
      ]} />
      <h3 className="font-semibold">{t('lines')}</h3>
      <CargoListGrid columns={lines} rowKey={({ id }) => id} empty={t('noLines')} query={loaded(bill.lines)} />
      <h3 className="font-semibold">{t('vatLines')}</h3>
      <p className="text-muted-foreground">{t(`vatWays.${bill.vatWay}`)}</p>
      <CargoListGrid columns={vatLines} rowKey={({ id }) => id} empty={t('noVat')} query={loaded(bill.vatLines)} />
      <DetailList items={[
        { label: t('net'), value: `${showAmount(bill.net)} ${bill.currency}` },
        { label: t('vat'), value: `${showAmount(bill.vat)} ${bill.currency}` },
        { label: t('total'), value: `${showAmount(bill.total)} ${bill.currency}` },
        { label: t('localTotal'), value: `${showAmount(bill.localTotal)} ${bill.localCurrency}` },
      ]} />
    </>
  );
}
