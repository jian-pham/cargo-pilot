'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { PageFailure } from '../shell/Failures';
import { useEditing } from '@/common/form/useEditing';
import { usePrograms } from '../programs/hooks';
import { usePackage } from './hooks';
import { PackageForm } from './PackageForm';

export function PackagePanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('packages');
  const common = useTranslations('common');
  const { data, error, refetch } = usePackage(panel.id);
  const all = usePrograms();
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const isNew = panel.id === 'new';
  const programs = all.data?.data;
  const record = data?.data;
  if (!programs || (!isNew && !record)) {
    const failure = all.error ?? error;
    return <RecordPanel panel={panel} title={t(isNew ? 'new' : 'one')}>{failure ? <PageFailure error={failure} onRetry={() => void (all.error ? all.refetch() : refetch())} /> : <Loading />}</RecordPanel>;
  }
  if (!record || isNew) {
    return (
      <RecordPanel panel={panel} title={t('new')}>
        <PackageForm record={null} programs={programs} onReload={() => {}} onSaved={({ id }) => { panel.saved(id); done(); }} />
      </RecordPanel>
    );
  }
  return (
    <RecordPanel panel={panel} title={record.code} note={record.name} onEdit={editing ? undefined : edit}>
      {editing ? <PackageForm key={round} record={record} programs={programs} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && <Notice tone="success">{common('saved')}</Notice>}
          <DetailList items={[
            { label: t('maxUsers'), value: record.maxUsers },
            { label: t('tenants'), value: record.tenants },
            { label: t('programs'), value: record.programs.map((code) => programs.find((program) => program.code === code)?.name ?? code).join(', ') || null },
          ]} />
        </>
      )}
    </RecordPanel>
  );
}
