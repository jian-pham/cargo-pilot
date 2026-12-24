'use client';
import { useLocale, useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { RecordPanel } from '@/common/components/RecordPanel';
import { nameIn, namesLine } from '@/common/menu/names';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { PageFailure, RecordMissing } from '../shell/Failures';
import { usePrograms } from './hooks';
import { OnLabel } from './OnLabel';

/** A program beside the list. The list comes whole, so the record is taken from it. */
export function ProgramPanel({ panel, onEdit }: { panel: PanelState; /** Opens its row, where it is changed. */ onEdit?: () => void }) {
  const t = useTranslations('programs');
  const locale = useLocale();
  const common = useTranslations('common');
  const { data, error, refetch } = usePrograms();
  const program = data?.data.find(({ code }) => code === panel.id);
  if (!program) {
    return (
      <RecordPanel panel={panel} title={panel.id}>
        {error ? <PageFailure error={error} onRetry={() => void refetch()} /> : data ? <RecordMissing /> : <Loading />}
      </RecordPanel>
    );
  }
  return (
    <RecordPanel panel={panel} title={program.code} note={nameIn(program, locale)} status={<OnLabel on={program.active} />} onEdit={onEdit}>
      <DetailList items={[
        { label: common('mainName'), value: program.name },
        { label: common('otherNames'), value: namesLine(program.names) || null },
        { label: t('packages'), value: program.sold ? program.packages : t('everyCompany') },
        { label: t('controls'), value: program.controls.map(({ name }) => name).join(', ') || null },
      ]} />
    </RecordPanel>
  );
}
