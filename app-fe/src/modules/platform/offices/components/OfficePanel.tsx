'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PageButtons } from '@/common/buttons/PageButtons';
import { DetailList } from '@/common/components/record/DetailList';
import { Loading } from '@/common/components/feedback/Loading';
import { Notice } from '@/common/components/feedback/Notice';
import { RecordPanel, waiting } from '@/common/components/record/RecordPanel';
import { RecordFailure } from '@/common/components/feedback/StatePage';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import { useEditing } from '@/common/form/useEditing';
import type { ScreenProps } from '@/common/navigation/page';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { RecordHistory } from '../../history/components/RecordHistory';
import { useAppContext } from '../../hooks';
import { Clock } from '@/common/components/Clock';
import { useOffice } from '../hooks';
import { OfficeForm } from './OfficeForm';
import { OfficeUsers } from './OfficeUsers';

export function OfficePanel({ panel, can, buttons }: { panel: PanelState } & Pick<ScreenProps, 'can' | 'buttons'>) {
  const t = useTranslations('office');
  const common = useTranslations('common');
  const history = useTranslations('history')('title');
  const { data, error, refetch } = useOffice(panel.id);
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const [added, setAdded] = useState(false);
  const programs = useAppContext({ refetchOnMount: false }).data?.data.programs ?? [];
  const seesUsers = programs.some(({ controls }) => controls.some(({ code }) => code === 'user:read'));
  const canWrite = can('office:write');
  if (panel.id === 'new') {
    return (
      <RecordPanel panel={panel} title={t('newTitle')}>
        <OfficeForm office={null} canWrite={canWrite} onSaved={({ id }) => { panel.saved(id); setAdded(true); }} />
      </RecordPanel>
    );
  }
  const office = data?.data;
  if (!office) return <RecordPanel panel={panel} title={t('one')} views={error ? [] : waiting({ ...(seesUsers && { users: t('people') }), history })}>{error ? <RecordFailure error={error} onRetry={refetch} /> : <Loading />}</RecordPanel>;
  const views = [
    ...(seesUsers ? [{ key: 'users', name: t('people'), content: <OfficeUsers office={office.code} /> }] : []),
    { key: 'history', name: history, content: <RecordHistory path={`/offices/${office.id}/history`} /> },
  ];
  return (
    <RecordPanel panel={panel} title={office.code} failure={error} note={office.name} onEdit={canWrite && !editing ? () => { setAdded(false); edit(); } : undefined} views={views}
      status={<StatusLabel tone={office.active ? 'success' : 'neutral'}>{t(office.active ? 'active' : 'inactive')}</StatusLabel>}>
      {editing
        ? <OfficeForm key={round} office={office} canWrite={canWrite} onReload={reload} onCancel={cancel} onSaved={done} />
        : (
          <>
            {(saved || added) && <Notice tone="success">{common('saved')}</Notice>}
            <DetailList items={[
              { label: t('name'), value: office.name },
              { label: t('timeZone'), value: office.timeZone },
              { label: '', value: <Clock zone={office.timeZone} /> },
              { label: t('activeUsers'), value: office.activeUsers },
            ]} />
            <PageButtons place="PANEL" buttons={buttons} record={office} />
          </>
        )}
    </RecordPanel>
  );
}
