'use client';
import { useTranslations } from 'next-intl';
import { ApiFailure } from '@/common/api/http';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import { Button } from '@/common/ui/button';
import type { AnyOption, ColumnsOption, LabelOption, OptionSubject } from '../../options/types';
import type { DraftState } from '../useDraft';
import { useSetupSaving } from '../useSetupSaving';
import { useShownNames } from '../useShownNames';
import { AllColumns } from './AllColumns';
import { AllFields } from './AllFields';
import { ChosenOne } from './ChosenOne';

type Props = {
  place: string; view: 'list' | 'form'; subjects: OptionSubject[]; options: AnyOption[]; columns?: ColumnsOption;
  /** By field or column. */
  labels: Map<string, LabelOption>;
  /** Those of the form that can be set, in its order. */
  fields: string[]; draft: DraftState; chosen: string | null; onChoose: (name: string | null) => void;
};

/** What can be set for the chosen field or column, or for all of the list or form while none is chosen. */
export function SetupPanel({ place, view, subjects, options, columns, labels, fields, draft, chosen, onChoose }: Props) {
  const t = useTranslations('setup');
  const common = useTranslations('common');
  const names = useShownNames(labels);
  const { asked, close, save, takeBack } = useSetupSaving({ draft, oursOf: names.oursOf, onChoose });
  const { refused } = draft;
  /** A refused name may be of the other view, since the names of both are saved together. */
  const isColumn = (name: string) => (view === 'list' ? draft.columns.some((one) => one.name === name) : !fields.includes(name));
  return (
    <aside data-testid="setup-panel" className="
      flex w-96 max-w-1/2 shrink-0 flex-col border-l border-border bg-card
      @max-3xl:h-1/2 @max-3xl:w-full @max-3xl:max-w-full @max-3xl:border-t @max-3xl:border-l-0
    ">
      <div className="grid min-h-0 flex-1 content-start gap-5 overflow-auto p-5">
        {refused?.field === null && (
          <FailureNotice error={refused.error}>
            {refused.error instanceof ApiFailure && refused.error.error.fields.map(({ name, message }) => <span key={name} className="block">{message}</span>)}
          </FailureNotice>
        )}
        {chosen !== null
          ? <ChosenOne place={place} view={view} name={chosen} isColumn={isColumn(chosen)} names={names} options={options} columns={columns} label={labels.get(chosen)} draft={draft} onAll={() => onChoose(null)} onTakeBack={() => takeBack(chosen)} />
          : view === 'form'
            ? <AllFields fields={fields} options={options} nameOf={names.bothOf} onChoose={onChoose} />
            : <AllColumns place={place} subjects={subjects} columns={columns} draft={draft} nameOf={names.bothOf} onChoose={onChoose} onTakeBack={() => takeBack(null)} />}
      </div>
      {draft.waits && (
        <footer className="flex shrink-0 justify-end gap-2 border-t border-border px-5 py-3">
          <Button variant="outline" data-testid="action-setup-discard" disabled={draft.sending} onClick={draft.discard}>{t('discard')}</Button>
          <Button data-testid="action-setup-save" disabled={draft.sending} onClick={save}>{common('save')}</Button>
        </footer>
      )}
      {asked && <ConfirmDialog {...asked} onCancel={close} onConfirm={() => { close(); asked.run(); }} />}
    </aside>
  );
}
