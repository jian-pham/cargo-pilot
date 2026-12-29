'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { Notice } from '@/common/components/feedback/Notice';
import { idOf } from '@/common/menu/tree';
import { withOpen } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import type { Program } from '../types';
import { ControlNames } from './ControlNames';
import { UrlLink } from './UrlLink';

/** The details of a program to read, and why companies may not see it. `hidden`: the standard menu does not show it. */
export function ProgramFacts({ program, hidden }: { program: Program; hidden: boolean }) {
  const t = useTranslations('programs');
  const common = useTranslations('common');
  return (
    <>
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
        ...(program.reserved ? [] : [{ label: t('controls'), value: program.buttons.length > 0 ? <ControlNames controls={program.buttons} /> : null }]),
      ]} />
    </>
  );
}
