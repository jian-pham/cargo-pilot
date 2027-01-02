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
import type { ScreenProps } from '@/common/navigation/page';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { choiceName } from '@/common/settings/fields';
import { useFieldSettings } from '@/common/settings/hooks';
import { RecordHistory } from '@/modules/platform/api';
import { usePartner } from '../hooks';
import { PartnerForm } from './PartnerForm';

export function PartnerPanel({ panel, can, buttons }: { panel: PanelState } & Pick<ScreenProps, 'can' | 'buttons'>) {
  const t = useTranslations();
  const { data, error, refetch } = usePartner(panel.id);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [round, setRound] = useState(0);
  const fields = useFieldSettings('MDM_CMP_PTN', panel.id);
  const canWrite = can('partner:write');
  if (panel.id === 'new') {
    return (
      <RecordPanel panel={panel} title={t('partner.newTitle')}>
        <PartnerForm partner={null} canWrite={canWrite} onSaved={({ id }) => { panel.saved(id); setSaved(true); }} />
      </RecordPanel>
    );
  }
  const partner = data?.data;
  if (!partner) return <RecordPanel panel={panel} title={t('partner.one')} views={error ? [] : waiting({ history: t('history.title') })}>{error ? <RecordFailure error={error} onRetry={refetch} /> : <Loading />}</RecordPanel>;
  const group = partner.partnerGroup && choiceName(fields.choices('partnerGroup'), partner.partnerGroup);
  // The form starts from what the backend holds now, not from what was read when the panel was opened.
  const edit = () => void refetch().then(() => { setSaved(false); setEditing(true); });
  const reload = () => void refetch().then(({ isSuccess }) => { if (isSuccess) setRound(round + 1); });
  return (
    <RecordPanel panel={panel} title={partner.code} failure={error} note={partner.name} onEdit={canWrite && !editing ? edit : undefined}
      views={[{ key: 'history', name: t('history.title'), content: <RecordHistory path={`/partners/${partner.id}/history`} /> }]}
      status={<StatusLabel tone={partner.active ? 'success' : 'neutral'}>{t(partner.active ? 'partner.active' : 'partner.inactive')}</StatusLabel>}>
      {editing
        ? <PartnerForm key={round} partner={partner} canWrite={canWrite} onReload={reload} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); setSaved(true); }} />
        : (
          <>
            {saved && <Notice tone="success">{t('common.saved')}</Notice>}
            <DetailList items={(['name', 'partnerGroup', 'taxId', 'address', 'email'] as const).filter((name) => !fields.hidden(name)).map((name) => ({ name, label: t(`partner.${name}`), value: name === 'partnerGroup' ? group : partner[name] }))} />
            <PageButtons place="PANEL" buttons={buttons} record={partner} />
          </>
        )}
    </RecordPanel>
  );
}
