'use client';
import { useLocale, useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { useEditing } from '@/common/form/useEditing';
import { nameIn } from '@/common/menu/names';
import { idOf } from '@/common/menu/tree';
import type { MenuNode } from '@/common/menu/types';
import { withOpen } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { PageFailure, RecordMissing } from '../shell/Failures';
import { usePrograms } from './hooks';
import { PageOf } from './PageOf';
import { ProgramForm } from './ProgramForm';
import { StateLabel } from './StateLabel';

/**
 * A program beside the list. The list comes whole, so the record is taken from it. One of the product is only read here, because the table
 * has all of it that can be changed. One that was added has a form, for its buttons.
 */
export function ProgramPanel({ panel, nodes }: { panel: PanelState; nodes: MenuNode[] }) {
  const t = useTranslations('programs');
  const locale = useLocale();
  const common = useTranslations('common');
  const { data, error, refetch } = usePrograms();
  const { editing, saved, round, edit, reload, cancel, done } = useEditing(refetch);
  const programs = data?.data;
  const program = programs?.find(({ code }) => code === panel.id);
  if (!program) {
    return (
      <RecordPanel panel={panel} title={panel.id}>
        {error ? <PageFailure error={error} onRetry={() => void refetch()} /> : data ? <RecordMissing /> : <Loading />}
      </RecordPanel>
    );
  }
  const hidden = !program.reserved && nodes.some(({ kind, code, hidden: out }) => kind === 'PROGRAM' && code === program.code && out);
  return (
    <RecordPanel panel={panel} title={program.code} note={program.name} status={program.reserved ? undefined : <StateLabel program={program} />} onEdit={program.own && !editing ? edit : undefined}>
      {editing ? <ProgramForm key={round} record={program} programs={programs!} onReload={reload} onCancel={cancel} onSaved={done} /> : (
        <>
          {saved && <Notice tone="success">{common('saved')}</Notice>}
          {program.reserved && <Notice tone="info">{t('reservedText')}</Notice>}
          {program.own && program.packages === 0 && (
            <Notice tone="warning">{t('needsPackage')} <AppLink href="packages" data-testid="link-packages" className="underline">{t('toPackages')}</AppLink></Notice>
          )}
          {hidden && <Notice tone="info">{t('notShown')} <AppLink href={`menu${withOpen('', idOf({ kind: 'PROGRAM', code: program.code }))}`} data-testid="link-menu" className="
            underline
          ">{t('inMenu')}</AppLink></Notice>}
          <DetailList items={[
            { label: common('mainName'), value: program.name },
            { label: t('page'), value: <PageOf code={program.code} /> },
            ...(program.reserved ? [] : [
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
