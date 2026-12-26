'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { RecordPanel } from '@/common/components/RecordPanel';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { PageFailure } from '../shell/Failures';
import { usePackage } from './hooks';
import { PackagePrograms } from './PackagePrograms';

/** To read. Its values are changed in the cells of the list. */
export function PackagePanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('packages');
  const { data, error, refetch } = usePackage(panel.id);
  const record = data?.data;
  if (!record) return <RecordPanel panel={panel} title={t('one')}>{error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />}</RecordPanel>;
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
