'use client';
import { useLocale, useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { nameIn } from '@/common/menu/names';
import { usePlaces } from '@/common/menu/places';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { systemApi } from '../session/client';
import { PageFailure, RecordMissing } from '../shell/Failures';
import { useEditing } from '@/common/form/useEditing';
import { usePrograms } from './hooks';
import { OnLabel } from './OnLabel';
import { ProgramForm } from './ProgramForm';

/** A program beside the list. The list comes whole, so the record is taken from it. */
export function ProgramPanel({ panel }: { panel: PanelState }) {
  const t = useTranslations('programs');
  const locale = useLocale();
  const place = usePlaces(systemApi)?.get(panel.id);
  const common = useTranslations('common');
  const { data, error, refetch } = usePrograms();
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const program = data?.data.find(({ code }) => code === panel.id);
  if (!program) {
    return (
      <RecordPanel panel={panel} title={panel.id}>
        {error ? <PageFailure error={error} onRetry={() => void refetch()} /> : data ? <RecordMissing /> : <Loading />}
      </RecordPanel>
    );
  }
  return (
    <RecordPanel panel={panel} title={program.code} note={nameIn(program, locale)} status={<OnLabel on={program.active} />} onEdit={editing ? undefined : edit}>
      {editing ? <ProgramForm key={round} program={program} place={place} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && <Notice tone="success">{common('saved')}</Notice>}
          <DetailList items={[
            { label: common('index'), value: place?.number ?? null },
            { label: common('mainName'), value: program.name },
            { label: common('otherNames'), value: Object.entries(program.names).map(([language, name]) => `${language}: ${name}`).join(', ') || null },
            { label: t('packages'), value: program.sold ? program.packages : t('everyCompany') },
            { label: t('controls'), value: program.controls.map(({ name }) => name).join(', ') || null },
          ]} />
        </>
      )}
    </RecordPanel>
  );
}
