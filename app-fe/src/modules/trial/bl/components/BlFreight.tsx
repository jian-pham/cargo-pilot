'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { Section } from '@/common/components/record/Section';
import { showAmount } from '@/common/form/amount';
import { LineTable, useLineCheck } from '@/common/gate/LineTable';
import { Opt } from '@/common/logic/opts';
import { Card, CardContent } from '@/common/ui/card';
import type { OpenBl } from '../gate';

/** What the customer is charged, what is owed, and what is left, as the backend worked it out at the last save. */
export function BlFreight({ open: { form, saved }, disabled }: { open: OpenBl; disabled: boolean }) {
  const t = useTranslations('demoBl');
  const charges = useLineCheck('charges');
  const costs = useLineCheck('costs');
  const money = (name: 'receivable' | 'tax' | 'payable' | 'profit') => ({ name, label: t(name), value: saved && `${showAmount(saved[name])} ${saved.currency}` });
  return (
    <div className="grid grid-cols-1 items-start gap-4 @5xl:grid-cols-2">
      <Card><CardContent>
        <form.AppField name="charges" validators={charges}>{() => <LineTable name="charges" disabled={disabled} />}</form.AppField>
      </CardContent></Card>
      <Opt name="costs">
        <Card><CardContent>
          <form.AppField name="costs" validators={costs}>{() => <LineTable name="costs" disabled={disabled} />}</form.AppField>
        </CardContent></Card>
      </Opt>
      <div data-testid="bl-sums">
        <Section title={t('sums')}>
          <p className="text-muted-foreground">{t('sumsText')}</p>
          <DetailList items={[money('receivable'), money('tax'), money('payable'), money('profit')]} />
        </Section>
      </div>
    </div>
  );
}
