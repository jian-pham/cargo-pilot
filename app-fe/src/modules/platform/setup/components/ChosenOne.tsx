'use client';
import { ArrowLeftIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/common/ui/button';
import { OptionChoice } from '../../options/components/OptionChoice';
import { type AnyOption, type ColumnsOption, isChoice, type LabelOption } from '../../options/types';
import type { DraftState } from '../useDraft';
import type { useShownNames } from '../useShownNames';
import { FromHere } from './From';
import { HiddenColumn } from './HiddenColumn';
import { NameOf } from './NameOf';

type Props = {
  place: string; view: 'list' | 'form'; name: string; isColumn: boolean; names: ReturnType<typeof useShownNames>;
  options: AnyOption[]; columns?: ColumnsOption; label?: LabelOption; draft: DraftState;
  /** Back to all of them. */
  onAll: () => void;
  /** Back to our name. */
  onTakeBack: () => void;
};

/** What can be set for one field or column. */
export function ChosenOne({ place, view, name, isColumn, names, options, columns, label, draft, onAll, onTakeBack }: Props) {
  const t = useTranslations('setup');
  const ours = useTranslations('option')('product');
  const { refused } = draft;
  return (
    <>
      <div className="grid justify-items-start gap-1">
        <Button variant="ghost" size="sm" className="-ml-2" data-testid="setup-all" onClick={onAll}><ArrowLeftIcon aria-hidden />{t(view === 'list' ? 'allColumns' : 'allFields')}</Button>
        <h2 className="text-base font-semibold">{t(isColumn ? 'column' : 'field', { name: names.nameOf(name) })}</h2>
        <p className="text-muted-foreground">{t('ourName', { name: names.oursOf(name) })}</p>
      </div>
      {view === 'list' && <HiddenColumn key={name} name={name} columns={columns} draft={draft} />}
      {view === 'form' && options.filter(isChoice).filter((option) => option.name.startsWith(`field.${name}.`)).map((option) => (
        <OptionChoice key={option.name} place={place} option={option} label={option.label} help={option.help} value={option.value} follows={{ text: ours, value: option.initial }}
          disabled={draft.sending} below={<FromHere own={option.value !== null} />} />
      ))}
      {label && (
        <NameOf key={`name ${name}`} option={label} names={draft.namesOf(name)} disabled={draft.sending} onChange={(next) => draft.rename(name, next)}
          error={refused?.field === name ? refused.error : undefined}>
          <FromHere own={label.value !== null} />
          {label.value !== null && <Button variant="outline" size="sm" className="self-start" data-testid="action-name-back" disabled={draft.sending} onClick={onTakeBack}>{t('nameBack')}</Button>}
        </NameOf>
      )}
    </>
  );
}
