'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import type { ScreenProps } from '@/common/navigation/screen';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { RecordHistory } from '@/modules/platform/api';
import { usePartner } from './hooks';
import { PartnerForm } from './PartnerForm';

export function PartnerPanel({ panel, can }: { panel: PanelState } & Pick<ScreenProps, 'can'>) {
  const t = useTranslations();
  const errorText = useErrorText();
  const { data, error, refetch } = usePartner(panel.id);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const canWrite = can('partner:write');
  if (panel.id === 'new') {
    return (
      <RecordPanel panel={panel} title={t('partner.newTitle')}>
        <PartnerForm partner={null} canWrite={canWrite} onSaved={({ id }) => { panel.saved(id); setSaved(true); }} />
      </RecordPanel>
    );
  }
  const partner = data?.data;
  if (!partner) return <RecordPanel panel={panel} title={t('partner.one')}>{error ? <Notice tone="error">{errorText.message(error)}</Notice> : <Loading />}</RecordPanel>;
  // The form starts from what the backend holds now, not from what was read when the panel was opened.
  const edit = () => void refetch().then(() => { setSaved(false); setEditing(true); });
  return (
    <RecordPanel panel={panel} title={partner.code} note={partner.name} onEdit={canWrite && !editing ? edit : undefined}
      views={[{ key: 'history', name: t('history.title'), content: <RecordHistory path={`/partners/${partner.id}/history`} /> }]}
      status={<StatusLabel tone={partner.active ? 'success' : 'neutral'}>{t(partner.active ? 'partner.active' : 'partner.inactive')}</StatusLabel>}>
      {editing
        ? <PartnerForm partner={partner} canWrite={canWrite} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); setSaved(true); }} />
        : (
          <>
            {saved && <Notice tone="success">{t('common.saved')}</Notice>}
            <DetailList items={(['name', 'taxId', 'address', 'email'] as const).map((name) => ({ label: t(`partner.${name}`), value: partner[name] }))} />
          </>
        )}
    </RecordPanel>
  );
}
