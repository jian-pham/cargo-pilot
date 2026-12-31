'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PageButtons } from '@/common/buttons/PageButtons';
import type { ScreenButton } from '@/common/buttons/types';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { allows } from '../state';
import type { Order, OrderAction } from '../types';
import { OrderStateLabel } from './OrderStateLabel';

type Props = {
  order: Order; buttons: ScreenButton[];
  /** Something is typed that is not saved. An action takes the order as it was saved, so it waits for that. */
  changed: boolean;
  busy: boolean; onAct: (action: OrderAction) => void;
};

/** Where the order stands, and what can be done with it. Which buttons there are, their names and their looks are data (ADR 0034). */
export function OrderActions({ order, buttons, changed, busy, onAct }: Props) {
  const t = useTranslations('demoOrder');
  /** It stays for the text while its window closes. */
  const [asked, setAsked] = useState<{ action: OrderAction; open: boolean }>({ action: 'confirm', open: false });
  const close = () => setAsked((now) => ({ ...now, open: false }));
  const does = (action: OrderAction) => ({ run: () => setAsked({ action, open: true }), disabled: busy || changed || !allows(order, action) });
  const { action, open } = asked;
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="order-actions">
      <OrderStateLabel state={order.state} />
      {order.invoiceNumber && <span data-testid="invoice-number">{t('invoiceNumber')}: <strong className="font-medium">{order.invoiceNumber}</strong></span>}
      <div className="ml-auto">
        <PageButtons place="PANEL" buttons={buttons} record={order} functions={{ 'confirm-order': { ...does('confirm') }, 'issue-order': { ...does('issue') }, 'cancel-order': { ...does('cancel') } }} />
      </div>
      {changed && buttons.length > 0 && <p className="w-full text-muted-foreground">{t('saveFirst')}</p>}
      <ConfirmDialog open={open} title={t(`actions.${action}.title`, { number: order.number ?? '' })} text={t(`actions.${action}.text`)} action={t(`actions.${action}.do`)} cancel={t('notNow')}
        danger={action === 'cancel'} onCancel={close} onConfirm={() => { close(); onAct(action); }} />
    </div>
  );
}
