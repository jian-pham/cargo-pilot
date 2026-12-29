'use client';
import { useTranslations } from 'next-intl';
import { Loading } from '@/common/components/feedback/Loading';
import { Section } from '@/common/components/record/Section';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import { LogicFacts } from '@/common/logic/LogicFacts';
import { useLogic } from '../hooks';

/** How the system calculates for this company, to read. Nothing is shown when its programs have no such option. */
export function LogicCard() {
  const t = useTranslations('option');
  const { data, error, refetch } = useLogic();
  if (data?.data.length === 0) return null;
  return (
    <Section title={t('logic')}>
      <p className="text-muted-foreground">{t('logicText')}</p>
      {data ? <LogicFacts options={data.data} /> : error ? <ReadFailure error={error} onRetry={refetch} /> : <Loading />}
    </Section>
  );
}
