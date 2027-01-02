'use client';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Loading } from '@/common/components/feedback/Loading';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import { DetailList } from '@/common/components/record/DetailList';
import { Section } from '@/common/components/record/Section';
import { showAmount } from '@/common/form/amount';
import type { LineHandle } from '@/common/gate/LineTable';
import { Opt } from '@/common/logic/opts';
import type { OpenBl } from '../gate';
import { useBlCharges } from '../hooks';
import type { BlCharge, FreightTable as TableName } from '../types';
import { FreightTable } from './freight/FreightTable';

const TABLES: TableName[] = ['charges', 'agentCharges', 'costs'];

/** The three tables know each other: a button of one adds lines to another. */
function FreightTables({ charges, ...props }: { open: OpenBl; charges: BlCharge[]; disabled: boolean }) {
  const handles = { charges: useRef<LineHandle>(null), agentCharges: useRef<LineHandle>(null), costs: useRef<LineHandle>(null) };
  return TABLES.map((name) => <Opt key={name} name={name}><FreightTable name={name} charges={charges} handles={handles} {...props} /></Opt>);
}

/** What the customer is charged, what is settled with the agent, what is owed, and what is left, as the backend worked it out at the last save. */
export function BlFreight({ open, disabled }: { open: OpenBl; disabled: boolean }) {
  const t = useTranslations('demoBl');
  const { data, error, refetch } = useBlCharges();
  const { saved } = open;
  const money = (name: 'receivable' | 'tax' | 'agentBalance' | 'payable' | 'profit') => ({ name, label: t(name), value: saved && `${showAmount(saved[name])} ${saved.currency}` });
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      {/* Without the charges nothing can be filled in, and no code is known. */}
      {data ? <FreightTables open={open} charges={data.data} disabled={disabled} /> : error ? <ReadFailure error={error} onRetry={refetch} /> : <Loading />}
      <div data-testid="bl-sums">
        <Section title={t('sums')}>
          <p className="text-muted-foreground">{t('sumsText')}</p>
          <DetailList items={[money('receivable'), money('tax'), money('agentBalance'), money('payable'), money('profit')]} />
        </Section>
      </div>
    </div>
  );
}
