'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { NewButton } from '@/common/components/record/NewButton';
import { Notice } from '@/common/components/feedback/Notice';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { Section } from '@/common/components/record/Section';
import { useOpts } from '@/common/logic/opts';
import { tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { DeleteOrder } from '../components/DeleteOrder';
import { DemoPage } from '../components/DemoPage';
import { OrderForm } from '../components/OrderForm';
import { OrderSums } from '../components/OrderSums';
import { useDeleteOrder } from '../hooks';
import type { Order } from '../types';

type Props = { lines: boolean; canWrite: boolean };

export const DemoFormScreen = ({ can }: Pick<ScreenProps, 'can'>) => <DemoOrder lines={false} canWrite={can('demo-form:write')} />;
export const DemoLinesScreen = ({ can }: Pick<ScreenProps, 'can'>) => <DemoOrder lines canWrite={can('demo-lines:write')} />;

function DemoOrder(props: Props) {
  /** null for a new one. `round` starts the form anew. */
  const [{ order, round }, setShown] = useState<{ order: Order | null; round: number }>({ order: null, round: 0 });
  const show = (next: Order | null) => setShown((now) => ({ order: next, round: now.round + 1 }));
  return <DemoPage kept={order?.choices}><ShownOrder key={round} {...props} order={order} show={show} /></DemoPage>;
}

function ShownOrder({ order, show, lines, canWrite }: Props & { order: Order | null; show: (order: Order | null) => void }) {
  const t = useTranslations('demoOrder');
  const nav = useNavigate();
  const { after } = useOpts();
  const remove = useDeleteOrder();
  function saved(next: Order) {
    void import('@/common/ui/sonner').then(({ toast }) => toast.success(t('saved', { number: next.number ?? '' })));
    show(after === undefined ? next : null);
    if (after === 'list') nav.push(tabName('ACC_OPR_DGR'));
  }
  return (
    <>
      <Section title={order ? t('one', { number: order.number ?? '' }) : t('newTitle')} action={order && canWrite && (
        <div className="flex flex-wrap justify-end gap-2">
          <DeleteOrder number={order.number ?? ''} deleting={remove.isPending} onDelete={() => remove.mutate(order, { onSuccess: () => show(null) })} />
          <NewButton onClick={() => show(null)} />
        </div>
      )}>
        {remove.isError && <SaveFailure error={remove.error} notDrawn={[{ name: 'tax', label: t('tax') }]} />}
        {order && <Notice tone="info">{t('keepsChoices')}</Notice>}
        <OrderForm order={order} lines={lines} canWrite={canWrite} onSaved={saved} />
      </Section>
      <OrderSums order={order} />
    </>
  );
}
