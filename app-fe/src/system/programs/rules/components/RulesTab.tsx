'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { withOpen } from '@/common/navigation/address';
import { AppLink } from '@/common/navigation/links';
import { NotLoaded } from '../../../shell/Failures';
import { useProgramNames, useProgramRules } from '../../hooks';
import type { Program } from '../../types';
import { useSettingsRound } from '../../useSettingsRound';
import { RulesForm } from './RulesForm';

/** Logic that is added to the save of a record, in the side panel of its program (02-design/logic.md). All rules are saved together, apart from the table. */
export function RulesTab({ program }: { program: Program }) {
  const t = useTranslations('programRules');
  return program.reserved ? <Notice tone="info">{t('noRecord')}</Notice> : <Loaded program={program} />;
}

function Loaded({ program }: { program: Program }) {
  const t = useTranslations('programRules');
  const nameOf = useProgramNames();
  const { data, error, refetch } = useProgramRules(program.code);
  const { round, ...how } = useSettingsRound(refetch);
  if (!data) return <NotLoaded error={error} onRetry={refetch} />;
  const { fields, rules, setAt } = data.data;
  if (fields.length === 0 && rules.length === 0) {
    return setAt
      ? <Notice tone="info">{t('setAt', { name: nameOf(setAt) })} <AppLink href={`programs${withOpen('', setAt)}`} data-testid="link-rules" className="
        underline
      ">{t('toSetAt')}</AppLink></Notice>
      : <Notice tone="info">{t('noRecord')}</Notice>;
  }
  return <RulesForm key={round} program={program} loaded={data.data} {...how} />;
}
