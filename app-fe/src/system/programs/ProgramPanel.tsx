'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { useEditing } from '@/common/form/useEditing';
import { nameIn, namesLine } from '@/common/menu/names';
import type { MenuNode } from '@/common/menu/types';
import { AppLink } from '@/common/navigation/links';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { PageFailure, RecordMissing } from '../shell/Failures';
import { usePrograms } from './hooks';
import { ProgramForm } from './ProgramForm';
import { StateLabel } from './StateLabel';
import type { NewProgram } from './types';

type Props = {
  panel: PanelState; nodes: MenuNode[];
  /** What a new one starts with. */
  proposal: NewProgram;
  /** Opens the row of one of the product, where it is changed. One that was added has a form here. */
  onEdit?: () => void;
  /** The one whose form the list asks for. It says so once. */
  asked: string | null; onAsked: () => void;
};

/** A program beside the list. The list comes whole, so the record is taken from it. */
export function ProgramPanel({ panel, nodes, proposal, onEdit, asked, onAsked }: Props) {
  const t = useTranslations('programs');
  const locale = useLocale();
  const common = useTranslations('common');
  const { data, error, refetch } = usePrograms();
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const programs = data?.data;
  const wanted = asked !== null && asked === panel.id;
  useEffect(() => {
    if (!wanted) return;
    onAsked();
    edit();
  });
  if (programs && panel.id === 'new') {
    return (
      <RecordPanel panel={panel} title={t('newProgram')}>
        <ProgramForm start={proposal} programs={programs} nodes={nodes} onReload={() => {}} onSaved={(code) => { panel.saved(code); done(); }} />
      </RecordPanel>
    );
  }
  const program = programs?.find(({ code }) => code === panel.id);
  if (!program) {
    return (
      <RecordPanel panel={panel} title={panel.id === 'new' ? t('newProgram') : panel.id}>
        {error ? <PageFailure error={error} onRetry={() => void refetch()} /> : data ? <RecordMissing /> : <Loading />}
      </RecordPanel>
    );
  }
  return (
    <RecordPanel panel={panel} title={program.code} note={nameIn(program, locale)} status={<StateLabel program={program} />} onEdit={editing || program.reserved ? undefined : program.own ? edit : onEdit}>
      {editing ? <ProgramForm key={round} record={program} start={program} programs={programs!} nodes={nodes} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && <Notice tone="success">{common('saved')}</Notice>}
          {program.reserved && <Notice tone="info">{t('reservedText')}</Notice>}
          {program.own && program.packages === 0 && (
            <Notice tone="warning">{t('needsPackage')} <AppLink href="packages" data-testid="link-packages" className="underline">{t('toPackages')}</AppLink></Notice>
          )}
          <DetailList items={[
            { label: common('mainName'), value: program.name },
            { label: common('otherNames'), value: namesLine(program.names) || null },
            ...(program.reserved ? [] : [
              { label: t('packages'), value: program.sold ? program.packages : t('everyCompany') },
              {
                label: t('controls'),
                value: program.controls.length > 0
                  ? <ul>{program.controls.map((control) => <li key={control.code}>{nameIn(control, locale)} <span className="
                    font-mono text-xs text-muted-foreground
                  ">{control.code}</span></li>)}</ul> : null,
              },
            ]),
          ]} />
        </>
      )}
    </RecordPanel>
  );
}
