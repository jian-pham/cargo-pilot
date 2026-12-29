'use client';
import { DownloadIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { showMoment } from '@/common/api/moment';
import { DetailList } from '@/common/components/record/DetailList';
import { Loading } from '@/common/components/feedback/Loading';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { RecordPanel } from '@/common/components/record/RecordPanel';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { RecordFailure } from '@/common/components/feedback/StatePage';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { toast } from '@/common/ui/sonner';
import { Differences } from './Differences';
import { save } from '../file';
import { useBackup, useRestoreBackup } from '../hooks';
import { usePeriod } from '../usePeriod';

/** A backup beside its list: what restoring it would change, and the button that does it. */
export function BackupPanel({ panel, mayChange }: { panel: PanelState; mayChange: boolean }) {
  const t = useTranslations('option');
  const period = usePeriod();
  const { data, error, isFetching, refetch } = useBackup(panel.id);
  const restore = useRestoreBackup(panel.id);
  if (!data) {
    return (
      <RecordPanel panel={panel} title={t('backup')}>
        {error == null ? <Loading /> : <RecordFailure error={error} onRetry={refetch} />}
      </RecordPanel>
    );
  }
  const { backup, file, compared } = data.data;
  // Another change came in between: what stands here is old, so the list is asked for again and the user looks at it once more.
  const confirm = () => restore.mutate(compared.version, { onSuccess: () => { toast.success(t('restored')); panel.close(); }, onError: () => void refetch() });
  return (
    <RecordPanel panel={panel} title={period(backup)} note={t('madeOn', { at: showMoment(backup.createdAt) })}>
      <DetailList items={[{ label: t('version'), value: backup.version }]} />
      <h3 className="font-semibold">{t('wouldChange')}</h3>
      <Differences compared={compared} />
      {restore.isError && <FailureNotice error={restore.error} />}
      <PanelButtons>
        <Button variant="outline" data-testid="action-download-backup" onClick={() => save(file)}><DownloadIcon aria-hidden />{t('download')}</Button>
        {mayChange && compared.differences.length > 0 && <Button data-testid="action-restore" disabled={restore.isPending || isFetching} onClick={confirm}>{t('restore')}</Button>}
      </PanelButtons>
    </RecordPanel>
  );
}
