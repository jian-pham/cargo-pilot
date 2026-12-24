'use client';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { useEditing } from '../shell/useEditing';
import { usePrograms } from './hooks';
import { OnLabel } from './OnLabel';
import { ProgramForm } from './ProgramForm';

/** A program beside the list. The list comes whole, so the record is taken from it. */
export function ProgramPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('programs');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const { data, error, refetch } = usePrograms();
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const program = data?.data.find(({ code }) => code === panel.id);
  if (!program) {
    return (
      <RecordPanel panel={panel} title={panel.id}>
        {error ? <Notice tone="error">{errorText.message(error)}</Notice> : data ? <Notice tone="error" status={404}>{common('recordMissing')}</Notice> : <Loading />}
      </RecordPanel>
    );
  }
  return (
    <RecordPanel panel={panel} title={program.code} note={program.name} status={<OnLabel on={program.active} />} onEdit={editing ? undefined : edit}>
      {editing ? <ProgramForm key={round} program={program} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && <Notice tone="success">{common('saved')}</Notice>}
          <DetailList items={[
            { label: t('nameEn'), value: program.nameEn },
            { label: t('nameVi'), value: program.nameVi },
            { label: t('packages'), value: program.packages },
            { label: t('controls'), value: program.controls.map(({ name }) => name).join(', ') || null },
          ]} />
        </>
      )}
    </RecordPanel>
  );
}
