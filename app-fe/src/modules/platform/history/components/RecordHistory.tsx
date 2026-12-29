'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { showMoment } from '@/common/api/moment';
import { Loading } from '@/common/components/feedback/Loading';
import { Pager } from '@/common/components/record/Pager';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import { Changes } from './Changes';
import { useHistory } from '../hooks';
import { useProgramName } from '../useProgramName';

/** What was changed on one record, for a tab of its panel. `path` is the call of its own module, such as `/partners/5/history`. */
export function RecordHistory({ path }: { path: string }) {
  const t = useTranslations('history');
  const failures = useTranslations('failures');
  const programName = useProgramName();
  const [page, setPage] = useState(0);
  const { data, error, refetch } = useHistory(path, page);
  if (!data) return error ? <ReadFailure error={error} onRetry={refetch} /> : <Loading />;
  const old = error && <FailureNotice error={error} before={failures('notRefreshed')} />;
  if (data.data.length === 0) return <>{old}<p className="text-muted-foreground">{t('noChanges')}</p></>;
  return (
    <>
      {old}
      <ol className="grid gap-4" data-testid="history">
        {data.data.map((change) => (
          <li key={change.id} className="grid gap-1 border-b border-border pb-4 last:border-0">
            <p><span className="font-medium">{t(`changed.${change.action}`)}</span> · {change.userName ?? change.loginId}</p>
            <p className="text-muted-foreground">
              {[showMoment(change.at), programName(change.screen), `${change.apiMethod ?? ''} ${change.apiPath ?? ''}`.trim()].filter(Boolean).join(' · ')}
            </p>
            <Changes change={change} />
          </li>
        ))}
      </ol>
      {data.meta && data.meta.total > data.meta.size && <Pager meta={data.meta} onPage={(next) => setPage(next.page)} />}
    </>
  );
}
