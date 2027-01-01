'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { Section } from '@/common/components/record/Section';
import { Opt } from '@/common/logic/opts';
import { Card, CardContent } from '@/common/ui/card';
import { showAmount } from '../../bill/amount';
import type { BlFormApi } from '../form';
import { type Line, type LineColumn, MOST_LINES, wrongLines } from '../lines';
import type { Bl } from '../types';
import { LineTable, useLineColumns } from './LineTable';

const check = (columns: LineColumn[]) => ({ value }: { value: Line[] }) => (value.length > MOST_LINES || wrongLines(value, columns).length ? 'invalid' : undefined);

/** What the customer is charged, what is owed, and what is left, as the backend worked it out at the last save. */
export function BlFreight({ form, saved, disabled }: { form: BlFormApi; saved: Bl | null; disabled: boolean }) {
  const t = useTranslations('demoBl');
  const charges = useLineColumns('charges');
  const costs = useLineColumns('costs');
  const money = (name: 'receivable' | 'tax' | 'payable' | 'profit') => ({ name, label: t(name), value: saved && `${showAmount(saved[name])} ${saved.currency}` });
  return (
    <div className="grid grid-cols-1 items-start gap-4 @5xl:grid-cols-2">
      <Card><CardContent>
        <form.AppField name="charges" validators={{ onSubmit: check(charges) }}>{() => <LineTable name="charges" disabled={disabled} />}</form.AppField>
      </CardContent></Card>
      <Opt name="costsTable">
        <Card><CardContent>
          <form.AppField name="costs" validators={{ onSubmit: check(costs) }}>{() => <LineTable name="costs" disabled={disabled} />}</form.AppField>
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
