'use client';
import { useTranslations } from 'next-intl';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { useEditing } from '@/common/form/useEditing';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { RightsTable } from '@/common/rights/RightsTable';
import { PageFailure } from '../../shell/Failures';
import { usePlaces, useStartingRights } from '../hooks';
import { givenIn, StartingRoleForm } from './StartingRoleForm';

const NOTHING = () => {};

/** What a starting role may do, beside the list. */
export function StartingRolePanel({ panel }: { panel: PanelState }) {
  const common = useTranslations('common');
  const { data, error, refetch } = useStartingRights(panel.id);
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const places = usePlaces();
  const rights = data?.data;
  if (!rights) return <RecordPanel panel={panel} title={panel.id}>{error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />}</RecordPanel>;
  return (
    <RecordPanel panel={panel} title={rights.role.code} note={rights.role.name} failure={error} onEdit={editing ? undefined : edit}>
      {editing ? <StartingRoleForm key={round} rights={rights} places={places} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && <Notice tone="success">{common('saved')}</Notice>}
          <RightsTable places={places} controls={rights.controls} chosen={givenIn(rights)} disabled onChange={NOTHING} />
        </>
      )}
    </RecordPanel>
  );
}
