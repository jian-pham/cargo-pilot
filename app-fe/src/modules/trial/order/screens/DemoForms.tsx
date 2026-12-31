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
import { OrderActions } from '../components/OrderActions';
import { OrderForm } from '../components/OrderForm';
import { OrderSums } from '../components/OrderSums';
import { useDeleteOrder, useOrderAction } from '../hooks';
import { isOpen } from '../state';
import type { Order, OrderAction } from '../types';

type Props = { lines: boolean; canWrite: boolean } & Pick<ScreenProps, 'buttons'>;

export const DemoFormScreen = ({ can, buttons }: Pick<ScreenProps, 'can' | 'buttons'>) => <DemoOrder lines={false} canWrite={can('demo-form:write')} buttons={buttons} />;
export const DemoLinesScreen = ({ can, buttons }: Pick<ScreenProps, 'can' | 'buttons'>) => <DemoOrder lines canWrite={can('demo-lines:write')} buttons={buttons} />;

function DemoOrder(props: Props) {
  /** null for a new one. `round` starts the form anew. */
  const [{ order, round }, setShown] = useState<{ order: Order | null; round: number }>({ order: null, round: 0 });
  const show = (next: Order | null) => setShown((now) => ({ order: next, round: now.round + 1 }));
  return <DemoPage kept={order?.choices}><ShownOrder key={round} {...props} order={order} show={show} /></DemoPage>;
}

function ShownOrder({ order, show, lines, canWrite, buttons }: Props & { order: Order | null; show: (order: Order | null) => void }) {
  const t = useTranslations('demoOrder');
  const nav = useNavigate();
  const { after } = useOpts();
  const remove = useDeleteOrder();
  const act = useOrderAction();
  const busy = remove.isPending || act.isPending;
  const tell = (text: string) => void import('@/common/ui/sonner').then(({ toast }) => toast.success(text));
  function run(action: OrderAction) {
    remove.reset();
    act.mutate({ order: order!, action }, { onSuccess: ({ data }) => { tell(t(`actions.${action}.done`, { number: data.number ?? '', invoice: data.invoiceNumber ?? '' })); show(data); } });
  }
  function saved(next: Order) {
    tell(t('saved', { number: next.number ?? '' }));
    show(after === undefined ? next : null);
    if (after === 'list') nav.push(tabName('ACC_OPR_DGR'));
  }
  return (
    <>
      <Section title={order ? t('one', { number: order.number ?? '' }) : t('newTitle')} action={order && canWrite && (
        <div className="flex flex-wrap justify-end gap-2">
          {isOpen(order) && <DeleteOrder number={order.number ?? ''} deleting={busy} onDelete={() => { act.reset(); remove.mutate(order, { onSuccess: () => show(null) }); }} />}
          <NewButton onClick={() => show(null)} />
        </div>
      )}>
        {remove.isError && <SaveFailure error={remove.error} notDrawn={[{ name: 'tax', label: t('tax') }, { name: 'state', label: t('state') }]} />}
        {/* The fields below show only what a save was refused for, so what the limit says of the customer stands here. */}
        {act.isError && <SaveFailure error={act.error} notDrawn={[{ name: 'state', label: t('state') }, { name: 'customer', label: t('customer') }]} />}
        {order && <Notice tone="info">{t('keepsChoices')}</Notice>}
        <OrderForm order={order} lines={lines} canWrite={canWrite} resting={busy} onSaved={saved}
          above={(changed) => order && <OrderActions order={order} buttons={buttons} changed={changed} busy={busy} onAct={run} />} />
      </Section>
      <OrderSums order={order} />
    </>
  );
}
