'use client';
import { useLocale, useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/DetailList';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { RecordPanel } from '@/common/components/RecordPanel';
import { nameIn } from '@/common/menu/names';
import { idOf } from '@/common/menu/tree';
import type { MenuNode } from '@/common/menu/types';
import { shownCode, withOpen } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { PageFailure, RecordMissing } from '../../shell/Failures';
import { ButtonsTab } from './ButtonsTab';
import { usePrograms } from '../hooks';
import { UrlLink } from './UrlLink';
import { RulesTab } from './RulesTab';
import { StateLabel } from './ProgramStateLabel';

/**
 * A program beside the list. The list comes whole, so the record is taken from it. Its details are only read here, because the
 * table has all of them that can be changed. Its buttons and its logic are set here.
 */
export function ProgramPanel({ panel, nodes, waits }: { panel: PanelState; nodes: MenuNode[]; /** Its line in the table has changes. */ waits: boolean }) {
  const t = useTranslations('programs');
  const locale = useLocale();
  const common = useTranslations('common');
  const { data, error, refetch } = usePrograms();
  const programs = data?.data;
  const program = programs?.find(({ code }) => code === panel.id);
  if (!program) {
    return (
      <RecordPanel panel={panel} title={panel.id}>
        {error ? <PageFailure error={error} onRetry={refetch} /> : data ? <RecordMissing /> : <Loading />}
      </RecordPanel>
    );
  }
  const hidden = !program.reserved && nodes.some(({ kind, code, hidden: out }) => kind === 'PROGRAM' && code === program.code && out);
  return (
    <RecordPanel panel={panel} title={shownCode(program)} note={program.name} status={program.reserved ? undefined : <StateLabel program={program} />}
      views={[{ key: 'buttons', name: t('controls'), keep: true, content: <ButtonsTab program={program} waits={waits} /> },
        { key: 'rules', name: t('rules'), keep: true, content: <RulesTab program={program} /> }]}>
          {program.reserved && <Notice tone="info">{t('reservedText')}</Notice>}
          {program.own && program.packages === 0 && (
            <Notice tone="warning">{t('needsPackage')} <AppLink href="packages" data-testid="link-packages" className="underline">{t('toPackages')}</AppLink></Notice>
          )}
          {hidden && <Notice tone="info">{t('notShown')} <AppLink href={`menu${withOpen('', idOf({ kind: 'PROGRAM', code: program.code }))}`} data-testid="link-menu" className="
            underline
          ">{t('inMenu')}</AppLink></Notice>}
          <DetailList items={[
            { label: common('mainName'), value: program.name },
            { label: t('url'), value: <UrlLink program={program} saved={!program.reserved} /> },
            ...(program.reserved ? [] : [
              {
                label: t('controls'),
                value: program.buttons.length > 0
                  ? <ul>{program.buttons.map((control) => <li key={control.code}>{nameIn(control, locale)} <span className="
                    font-mono text-xs text-muted-foreground
                  ">{control.code}</span></li>)}</ul> : null,
              },
            ]),
          ]} />
    </RecordPanel>
  );
}
