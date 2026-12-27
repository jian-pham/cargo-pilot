'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { PageButtons } from '@/common/buttons/PageButtons';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import type { ScreenProps } from '@/common/navigation/page';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { RecordHistory } from '../history/RecordHistory';
import { useAppContext } from '../hooks';
import { Clock } from '@/common/components/Clock';
import { useOffice } from './hooks';
import { OfficeForm } from './OfficeForm';
import { OfficeUsers } from './OfficeUsers';

export function OfficePanel({ panel, can, buttons }: { panel: PanelState } & Pick<ScreenProps, 'can' | 'buttons'>) {
  const t = useTranslations('office');
  const common = useTranslations('common');
  const history = useTranslations('history')('title');
  const errorText = useErrorText();
  const { data, error, refetch } = useOffice(panel.id);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const programs = useAppContext({ refetchOnMount: false }).data?.data.programs ?? [];
  const seesUsers = programs.some(({ controls }) => controls.some(({ code }) => code === 'user:read'));
  const canWrite = can('office:write');
  if (panel.id === 'new') {
    return (
      <RecordPanel panel={panel} title={t('newTitle')}>
        <OfficeForm office={null} canWrite={canWrite} onSaved={({ id }) => { panel.saved(id); setSaved(true); }} />
      </RecordPanel>
    );
  }
  const office = data?.data;
  if (!office) return <RecordPanel panel={panel} title={t('one')}>{error ? <Notice tone="error">{errorText.message(error)}</Notice> : <Loading />}</RecordPanel>;
  const views = [
    ...(seesUsers ? [{ key: 'users', name: t('people'), content: <OfficeUsers office={office.code} /> }] : []),
    { key: 'history', name: history, content: <RecordHistory path={`/offices/${office.id}/history`} /> },
  ];
  // The form starts from what the backend holds now, not from what was read when the panel was opened.
  const edit = () => void refetch().then(() => { setSaved(false); setEditing(true); });
  return (
    <RecordPanel panel={panel} title={office.code} note={office.name} onEdit={canWrite && !editing ? edit : undefined} views={views}
      status={<StatusLabel tone={office.active ? 'success' : 'neutral'}>{t(office.active ? 'active' : 'inactive')}</StatusLabel>}>
      {editing
        ? <OfficeForm office={office} canWrite={canWrite} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); setSaved(true); }} />
        : (
          <>
            {saved && <Notice tone="success">{common('saved')}</Notice>}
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
