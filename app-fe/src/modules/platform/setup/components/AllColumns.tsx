'use client';
import { useTranslations } from 'next-intl';
import { Button } from '@/common/ui/button';
import { type ColumnsOption, isChoice, type OptionSubject } from '../../options/types';
import type { DraftState } from '../useDraft';
import { FromHere } from './From';
import { Name, Names } from './Names';
import { OwnColumnsNotice } from './OwnColumnsNotice';
import { SharedOption } from './SharedOption';
import { Toggle } from './Toggle';

type Props = {
  place: string; subjects: OptionSubject[]; columns?: ColumnsOption; draft: DraftState; nameOf: (column: string) => string; onChoose: (name: string) => void;
  /** Back to our columns. */
  onTakeBack: () => void;
};

/** What can be set for the list as a whole, and its columns to choose one. */
export function AllColumns({ place, subjects, columns, draft, nameOf, onChoose, onTakeBack }: Props) {
  const t = useTranslations('setup');
  return (
    <>
      {columns && (
        <>
          <Names title={t('allColumns')} text={t('columnsText')}>
            {draft.columns.map(({ name, hidden }) => <Name key={name} name={name} label={nameOf(name)} mark={hidden ? 'hidden' : undefined} onChoose={onChoose} />)}
          </Names>
          <Toggle testId="setup-lock" label={t('lock')} help={t('lockHelp')} checked={draft.locked} disabled={draft.sending} onChange={draft.lock} />
          <div className="grid justify-items-start gap-2">
            <FromHere own={columns.value !== null} />
            {columns.value !== null && <Button variant="outline" size="sm" data-testid="action-columns-back" disabled={draft.sending} onClick={onTakeBack}>{t('columnsBack')}</Button>}
          </div>
          {!draft.locked && <OwnColumnsNotice place={place} />}
        </>
      )}
      {subjects.map((subject) => subject.options.filter(isChoice).map((option) => <SharedOption key={option.name} place={place} subject={subject} option={option} disabled={draft.sending} />))}
    </>
  );
}
