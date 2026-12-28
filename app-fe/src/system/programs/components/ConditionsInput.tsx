'use client';
import { PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Comparison, Condition } from '@/common/buttons/types';
import { Button } from '@/common/ui/button';
import { FieldError, FieldLegend, FieldSet } from '@/common/ui/field';
import type { AskedField } from '../types';
import { ConditionLine } from './ConditionLine';

const MOST_CONDITIONS = 10;

type Props = {
  legend: string; fields: AskedField[]; comparisons: readonly Comparison[]; conditions: Condition[];
  /** What is wrong with all of them, and with one. */
  wrong: string | undefined; wrongAt: (at: number) => string | undefined;
  /** Puts the box of the values of one condition into the field of the form that holds them. */
  inForm: (at: number, box: ReactNode) => ReactNode;
  onChange: (conditions: Condition[]) => void;
};

/** The conditions of a button or of a rule. All of them must be met. */
export function ConditionsInput({ legend, fields, comparisons, conditions, wrong, wrongAt, inForm, onChange }: Props) {
  const t = useTranslations('programButtons');
  return (
    <FieldSet data-testid="conditions" className="grid gap-3">
      <FieldLegend variant="label">{legend}</FieldLegend>
      {conditions.map((condition, i) => (
        <ConditionLine key={i} fields={fields} comparisons={comparisons} i={i} condition={condition} wrong={wrongAt(i)} inForm={(box) => inForm(i, box)}
          onChange={(next) => onChange(next ? conditions.with(i, next) : conditions.filter((_, one) => one !== i))} />
      ))}
      {wrong && <FieldError>{wrong}</FieldError>}
      <Button variant="outline" size="sm" className="justify-self-start" data-testid="action-add-condition" disabled={fields.length === 0 || conditions.length >= MOST_CONDITIONS}
        onClick={() => onChange([...conditions, { field: fields[0]!.name, comparison: 'IS', values: [] }])}><PlusIcon aria-hidden />{t('addCondition')}</Button>
    </FieldSet>
  );
}
