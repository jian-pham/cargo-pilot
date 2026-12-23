'use client';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { showMoment } from '@/common/api/moment';
import { CopyField } from '@/common/components/CopyField';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/common/ui/sheet';
import { Changes } from './Changes';
import { useActivity } from './hooks';
import { Result } from './Result';
import { useProgramName } from './useProgramName';

/** One action, and what it changed. Open while `id` is given. */
export function ActivityPanel({ id, onClose }: { id: number | null; onClose: () => void }) {
  const t = useTranslations('history');
  return (
    <Sheet open={id !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent data-testid="activity" className="data-[side=right]:sm:max-w-lg">
        <SheetHeader><SheetTitle>{t('oneAction')}</SheetTitle></SheetHeader>
        <div className="grid min-h-0 content-start gap-6 overflow-auto px-4 pb-4">{id !== null && <Detail id={id} />}</div>
      </SheetContent>
    </Sheet>
  );
}

function Detail({ id }: { id: number }) {
  const t = useTranslations('history');
  const errorText = useErrorText();
  const programName = useProgramName();
  const { data, error } = useActivity(id);
  if (error) return <Notice tone="error">{errorText.message(error)}</Notice>;
  if (!data) return <Loading />;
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
