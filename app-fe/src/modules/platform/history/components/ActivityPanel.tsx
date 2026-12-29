'use client';
import { useTranslations } from 'next-intl';
import { showMoment } from '@/common/api/moment';
import { CopyField } from '@/common/components/CopyField';
import { DetailList } from '@/common/components/record/DetailList';
import { Loading } from '@/common/components/feedback/Loading';
import { RecordPanel } from '@/common/components/record/RecordPanel';
import { RecordFailure } from '@/common/components/feedback/StatePage';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Changes } from './Changes';
import { useActivity } from '../hooks';
import { Result } from './Result';
import { useProgramName } from '../useProgramName';

/** One action, and what it changed, beside the list. */
export function ActivityPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('history');
  return <RecordPanel panel={panel} title={t('oneAction')}><Detail id={panel.id} /></RecordPanel>;
}

function Detail({ id }: { id: string }) {
  const t = useTranslations('history');
  const programName = useProgramName();
  const { data, error, refetch } = useActivity(id);
  if (!data) return error ? <RecordFailure error={error} onRetry={refetch} /> : <Loading />;
  const { activity: a, changes } = data.data;
  const entityName = (entity: string) => (t.has(`entities.${entity}`) ? t(`entities.${entity}`) : entity);
  return (
    <>
      <DetailList items={[
        { label: t('at'), value: showMoment(a.at) },
        { label: t('user'), value: a.loginId && (a.userName ? `${a.userName} (${a.loginId})` : a.loginId) },
        { label: t('office'), value: a.office },
        { label: t('screen'), value: programName(a.screen) || null },
        { label: t('action'), value: t(`actions.${a.action}`) },
        { label: t('result'), value: <Result activity={a} /> },
        { label: t('api'), value: a.apiPath && `${a.apiMethod} ${a.apiPath}` },
        { label: t('duration'), value: a.durationMs === null ? null : t('milliseconds', { ms: a.durationMs }) },
        ...(a.clientIp ? [{ label: t('clientIp'), value: a.clientIp }] : []),
      ]} />
      <section className="grid gap-3">
        <h3 className="font-medium">{t('changes')}</h3>
        {changes.length === 0 && <p className="text-muted-foreground">{t('nothingChanged')}</p>}
        {changes.map((change) => (
          <div key={change.id} className="grid gap-1">
            <p>{t(`changed.${change.action}`)}: {entityName(change.entity)} {change.recordCode ?? change.recordId}</p>
            <Changes change={change} />
          </div>
        ))}
      </section>
      {a.traceId && <CopyField label={t('traceId')} value={a.traceId} note={t('traceNote')} />}
    </>
  );
}
