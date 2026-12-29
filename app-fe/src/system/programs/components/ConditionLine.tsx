'use client';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, type ReactNode } from 'react';
import type { Comparison, Condition } from '@/common/buttons/types';
import { CheckListInput } from '@/common/form/fields';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import { useFieldTexts } from '../buttons/button-texts';
import { takesValues, valuesFor } from '../conditions';
import type { AskedField } from '../types';
import { Chosen } from './Chosen';
import { ValuesInput } from './ValuesInput';

type Props = {
  fields: AskedField[]; comparisons: readonly Comparison[]; i: number; condition: Condition; wrong: string | undefined;
  /** Puts the box of the values into the field of the form that holds them. */
  inForm: (box: ReactNode) => ReactNode; /** Null takes it away. */ onChange: (next: Condition | null) => void;
};

/** One condition of a button or of a rule. */
export function ConditionLine({ fields, comparisons, i, condition, wrong, inForm, onChange }: Props) {
  const t = useTranslations('programButtons');
  const texts = useFieldTexts();
  const fixed = fields.find((one) => one.name === condition.field)?.values ?? [];
  // One that this version does not have stays to be read.
  const names = [...new Set([...fields.map(({ name }) => name), condition.field])];
  return (
    <div data-testid={`condition-${i}`} className="grid gap-2 rounded-md border border-border p-3">
      <div className="grid grid-cols-2 items-start gap-2 @md:grid-cols-[1fr_1fr_1fr_auto]">
        <Chosen label={t('field')} testId={`condition-${i}-field`} value={condition.field} options={names.map((name) => ({ value: name, label: texts.field(name) }))}
          onChange={(field) => onChange({ ...condition, field, values: [] })} />
        <Chosen label={t('comparison')} testId={`condition-${i}-comparison`} value={condition.comparison} options={comparisons.map((one) => ({ value: one, label: t(`comparisons.${one}`) }))}
          onChange={(comparison) => onChange({ ...condition, comparison: comparison as Comparison, values: valuesFor(comparison as Comparison, condition.values) })} />
        {!takesValues(condition.comparison) ? <span /> : (
          <Fragment key={`${condition.field} ${condition.comparison}`}>{inForm(condition.comparison === 'ONE_OF' && fixed.length > 0
            ? <CheckListInput label={t('values.label')} options={fixed.map((value) => ({ value, label: texts.value(value) }))} />
            : <ValuesInput label={t(condition.comparison === 'ONE_OF' ? 'values.several' : 'values.label')} several={condition.comparison === 'ONE_OF'} fixed={fixed.map((value) => ({ value, label: texts.value(value) }))} />)}</Fragment>
        )}
        <Button variant="ghost" size="icon-sm" data-testid={`action-remove-condition-${i}`} aria-label={t('removeCondition')} title={t('removeCondition')} onClick={() => onChange(null)}><XIcon aria-hidden /></Button>
      </div>
      {wrong && <FieldError>{wrong}</FieldError>}
    </div>
  );
}
