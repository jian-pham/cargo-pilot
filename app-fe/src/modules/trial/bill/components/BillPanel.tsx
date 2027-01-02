'use client';
import { useTranslations } from 'next-intl';
import { PageButtons } from '@/common/buttons/PageButtons';
import { Loading } from '@/common/components/feedback/Loading';
import { Notice } from '@/common/components/feedback/Notice';
import { RecordPanel, waiting } from '@/common/components/record/RecordPanel';
import { RecordFailure } from '@/common/components/feedback/StatePage';
import { useEditing } from '@/common/form/useEditing';
import type { ScreenProps } from '@/common/navigation/page';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { RecordHistory } from '@/modules/platform/api';
import { useBill, useBillStart } from '../hooks';
import type { Bill } from '../types';
import { BillFacts } from './BillFacts';
import { BillForm } from './BillForm';

type Props = { panel: PanelState } & Pick<ScreenProps, 'can' | 'buttons'>;

export function BillPanel({ panel, can, buttons }: Props) {
  const t = useTranslations();
  const { data, error, refetch } = useBill(panel.id);
  const form = useEditing(refetch);
  const canWrite = can('trial-bill:write');
  if (panel.id === 'new') return <RecordPanel panel={panel} title={t('trialBill.newTitle')}><NewBill canWrite={canWrite} onSaved={({ id }) => { panel.saved(id); form.done(); }} /></RecordPanel>;
  const bill = data?.data;
  if (!bill) return <RecordPanel panel={panel} title={t('trialBill.one')} views={error ? [] : waiting({ history: t('history.title') })}>{error ? <RecordFailure error={error} onRetry={refetch} /> : <Loading />}</RecordPanel>;
  return (
    <RecordPanel panel={panel} title={bill.number} failure={error} note={bill.customerName ?? undefined} onEdit={canWrite && !form.editing ? form.edit : undefined}
      views={[{ key: 'history', name: t('history.title'), content: <RecordHistory path={`/trial-bills/${bill.id}/history`} /> }]}>
      {form.editing
        ? <BillForm key={form.round} bill={bill} start={bill} canWrite={canWrite} onReload={form.reload} onCancel={form.cancel} onSaved={form.done} />
        : (
          <>
            {form.saved && <Notice tone="success">{t('common.saved')}</Notice>}
            <BillFacts bill={bill} />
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
