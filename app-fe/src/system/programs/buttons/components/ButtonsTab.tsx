'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { NotLoaded } from '../../../shell/Failures';
import { useProgramButtons } from '../../hooks';
import type { Program } from '../../types';
import { useSettingsRound } from '../../useSettingsRound';
import { ButtonsForm } from './ButtonsForm';

/** The buttons of a program, in its side panel (02-design/buttons.md). They are saved together, apart from the table. */
export function ButtonsTab({ program, waits }: { program: Program; waits: boolean }) {
  const t = useTranslations('programButtons');
  // The product keeps the code only: there is nothing in the catalog that could have buttons.
  return program.reserved ? <Notice tone="info">{t('saveProgramFirst')}</Notice> : <Loaded program={program} waits={waits} />;
}

function Loaded({ program, waits }: { program: Program; waits: boolean }) {
  const { data, error, refetch } = useProgramButtons(program.code);
  const { round, ...how } = useSettingsRound(refetch);
  if (!data) return <NotLoaded error={error} onRetry={refetch} />;
  return <ButtonsForm key={round} program={program} loaded={data.data} waits={waits} {...how} />;
}
