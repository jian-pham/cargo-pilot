'use client';
import { useTranslations } from 'next-intl';
import { RecordPanel, waiting } from '@/common/components/record/RecordPanel';
import type { MenuNode } from '@/common/menu/types';
import { shownCode } from '@/common/navigation/address';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { NotLoaded, RecordMissing } from '../../shell/Failures';
import { usePrograms } from '../hooks';
import { ButtonsTab } from '../buttons/components/ButtonsTab';
import { ProgramFacts } from './ProgramFacts';
import { ProgramStateLabel } from './ProgramStateLabel';
import { RulesTab } from '../rules/components/RulesTab';

/**
 * A program beside the list. The list comes whole, so the record is taken from it. Its details are only read here, because the
 * table has all of them that can be changed. Its buttons and its logic are set here.
 */
export function ProgramPanel({ panel, nodes, waits }: { panel: PanelState; nodes: MenuNode[]; /** Its line in the table has changes. */ waits: boolean }) {
  const t = useTranslations('programs');
  const { data, error, refetch } = usePrograms();
  const program = data?.data.find(({ code }) => code === panel.id);
  if (!program) {
    return (
      <RecordPanel panel={panel} title={panel.id} views={data || error ? [] : waiting({ buttons: t('controls'), rules: t('rules') })}>
        {data && !error ? <RecordMissing /> : <NotLoaded error={error} onRetry={refetch} />}
      </RecordPanel>
    );
  }
  const hidden = !program.reserved && nodes.some(({ kind, code, hidden: out }) => kind === 'PROGRAM' && code === program.code && out);
  return (
    <RecordPanel panel={panel} title={shownCode(program)} note={program.name} status={program.reserved ? undefined : <ProgramStateLabel program={program} />}
      views={[
        { key: 'buttons', name: t('controls'), keep: true, content: <ButtonsTab program={program} waits={waits} /> },
        { key: 'rules', name: t('rules'), keep: true, content: <RulesTab program={program} /> },
      ]}>
      <ProgramFacts program={program} hidden={hidden} />
    </RecordPanel>
  );
}
