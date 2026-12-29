'use client';
import { useTranslations } from 'next-intl';
import { showClock } from '@/common/api/moment';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { Section } from '@/common/components/record/Section';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { DownloadCurrent } from './DownloadCurrent';
import { useBackupList } from '../hooks';
import { LoadFile } from './LoadFile';
import type { Backup } from '../types';
import { usePeriod } from '../usePeriod';

/** The options as a file, and the backups of every week and month (settings-file.md). */
export function FileAndBackups({ panel, mayChange }: { panel: PanelState; mayChange: boolean }) {
  const t = useTranslations('option');
  const period = usePeriod();
  const columns: ListColumn<Backup>[] = [
    { key: 'period', header: t('period'), cell: (b) => <span className="font-medium">{period(b)}</span> },
    { key: 'createdAt', header: t('made'), cell: (b) => showClock(b.createdAt) },
    { key: 'version', header: t('version'), cell: (b) => b.version, width: 100 },
  ];
  const actions = useRecordActions<Backup>(panel, { id: (b) => b.id });
  return (
    <Section title={t('fileAndBackups')} action={(
      <div className="flex flex-wrap justify-end gap-2">
        <DownloadCurrent label={t('download')} testId="action-download" />
        {mayChange && <LoadFile />}
      </div>
    )}>
      <p className="text-muted-foreground">{t('backupsText')}</p>
      <CargoListGrid columns={columns} query={useBackupList()} rowKey={(b) => b.id} actions={actions} empty={t('noBackup')} />
    </Section>
  );
}
