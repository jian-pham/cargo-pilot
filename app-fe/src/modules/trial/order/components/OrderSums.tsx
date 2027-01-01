'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { Section } from '@/common/components/record/Section';
import { Opt } from '@/common/logic/opts';
import { showAmount } from '@/common/form/amount';
import type { Order } from '../types';

/** What the backend worked out for a saved order. */
export function OrderSums({ order }: { order: Order | null }) {
  const t = useTranslations('demoOrder');
  const money = (name: 'net' | 'tax' | 'withheld' | 'total') => ({ name, label: t(name), value: order && `${showAmount(order[name])} ${order.currency}` });
  return (
    <Opt name="summary">
      <div data-testid="order-sums">
        <Section title={t('sums')}>
          {!order && <p className="text-muted-foreground">{t('sumsLater')}</p>}
          <DetailList items={[
            money('net'), money('tax'), money('withheld'), money('total'),
            { name: 'localTotal', label: t('localTotal'), value: order && `${showAmount(order.localTotal)} ${order.localCurrency}` },
            { name: 'tasks', label: t('tasks'), value: order?.tasks },
          ]} />
        </Section>
      </div>
    </Opt>
  );
}
