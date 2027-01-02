'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { RecordPanel, waiting } from '@/common/components/record/RecordPanel';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { NotLoaded } from '../../shell/Failures';
import { usePackage } from '../hooks';
import { PackagePrograms } from './PackagePrograms';

/** To read. Its values are changed in the cells of the list. */
export function PackagePanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('packages');
  const { data, error, refetch } = usePackage(panel.id);
  const record = data?.data;
  if (!record) return <RecordPanel panel={panel} title={t('one')} views={error ? [] : waiting({ programs: t('programs') })}><NotLoaded error={error} onRetry={refetch} /></RecordPanel>;
  return (
    <RecordPanel panel={panel} title={record.code} note={record.name}
      views={[{ key: 'programs', name: t('programs'), content: <PackagePrograms codes={record.programs} /> }]}>
      <DetailList items={[
        { label: t('maxUsers'), value: record.maxUsers },
        { label: t('tenants'), value: record.tenants },
      ]} />
    </RecordPanel>
  );
}
