'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Clock } from '@/common/components/Clock';
import { PageButtons } from '@/common/buttons/PageButtons';
import { DetailList } from '@/common/components/record/DetailList';
import { Loading } from '@/common/components/feedback/Loading';
import { Notice } from '@/common/components/feedback/Notice';
import { RecordPanel, waiting } from '@/common/components/record/RecordPanel';
import { RecordFailure } from '@/common/components/feedback/StatePage';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import { usePlaceNames } from '@/common/form/places';
import { useEditing } from '@/common/form/useEditing';
import type { ScreenProps } from '@/common/navigation/page';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { RecordHistory } from '@/modules/platform/api';
import { useLocation } from '../hooks';
import { LocationForm } from './LocationForm';

export function LocationPanel({ panel, can, buttons }: { panel: PanelState } & Pick<ScreenProps, 'can' | 'buttons'>) {
  const t = useTranslations('location');
  const common = useTranslations('common');
  const places = usePlaceNames();
  const { data, error, refetch } = useLocation(panel.id);
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const [added, setAdded] = useState(false);
  const canWrite = can('location:write');
  if (panel.id === 'new') {
    return (
      <RecordPanel panel={panel} title={t('newTitle')}>
        <LocationForm location={null} canWrite={canWrite} onSaved={({ id }) => { panel.saved(id); setAdded(true); }} />
      </RecordPanel>
    );
  }
  const location = data?.data;
  if (!location) return <RecordPanel panel={panel} title={t('one')} views={error ? [] : waiting({ history: common('history') })}>{error ? <RecordFailure error={error} onRetry={refetch} /> : <Loading />}</RecordPanel>;
  return (
    <RecordPanel panel={panel} title={location.code} failure={error} note={location.name} onEdit={canWrite && !editing ? () => { setAdded(false); edit(); } : undefined}
      views={[{ key: 'history', name: common('history'), content: <RecordHistory path={`/locations/${location.id}/history`} /> }]}
      status={<StatusLabel tone={location.active ? 'success' : 'neutral'}>{t(location.active ? 'active' : 'inactive')}</StatusLabel>}>
      {editing
        ? <LocationForm key={round} location={location} canWrite={canWrite} onReload={reload} onCancel={cancel} onSaved={done} />
        : (
          <>
            {(saved || added) && <Notice tone="success">{common('saved')}</Notice>}
            <DetailList items={[
              { name: 'name', label: t('name'), value: location.name },
              { name: 'country', label: t('country'), value: places.country(location.country) },
              { name: 'kinds', label: t('kinds'), value: location.kinds.map((kind) => t(`kindNames.${kind}`)).join(', ') },
              { name: 'timeZone', label: t('timeZone'), value: location.timeZone },
              { label: '', value: <Clock zone={location.timeZone} /> },
            ]} />
            <PageButtons place="PANEL" buttons={buttons} record={location} />
          </>
        )}
    </RecordPanel>
  );
}
