'use client';
import { XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, type ReactNode, useState } from 'react';
import type { Comparison, Condition } from '@/common/buttons/types';
import { CheckListInput } from '@/common/form/fields';
import { Labelled, useLabelled } from '@/common/form/labelled';
import { NAME_LENGTH } from '@/common/menu/names';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import { Input } from '@/common/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { type AskedField, takesValues, valuesFor } from '../conditions';
import { useFieldTexts } from '../button-texts';

/** A select whose value is not one field of the form. */
export function Chosen({ label, testId, value, options, error, onChange }: { label: string; testId: string; value: string; options: { value: string; label: string }[]; error?: string; onChange: (value: string) => void }) {
  return (
    <Labelled label={label} error={error} id={testId}>
      <Select items={options} value={value} onValueChange={(next) => { if (next) onChange(next); }}>
        <SelectTrigger id={testId} data-testid={testId} className="w-full" aria-invalid={error ? true : undefined}><SelectValue /></SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>{options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
      </Select>
    </Labelled>
  );
}

type LineProps = {
  fields: AskedField[]; comparisons: readonly Comparison[]; i: number; condition: Condition; wrong: string | undefined;
  /** Puts the box of the values into the field of the form that holds them. */
  inForm: (box: ReactNode) => ReactNode; /** Null takes it away. */ onChange: (next: Condition | null) => void;
};

/** One condition of a button or of a rule. */
export function ConditionLine({ fields, comparisons, i, condition, wrong, inForm, onChange }: LineProps) {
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

/** What a field is compared with: one of a fixed list, a text, or several texts with commas between them. */
function ValuesInput({ label, several, fixed }: { label: string; several: boolean; fixed: { value: string; label: string }[] }) {
  const { field, error, control } = useLabelled<string[]>();
  const choose = useTranslations('common')('choose');
  // The commas are typed too, so the box keeps its own text.
  const [text, setText] = useState(field.state.value.join(', '));
  if (fixed.length > 0) {
    return (
      <Labelled label={label} error={error} id={control.id}>
        <Select items={fixed} value={field.state.value[0] ?? null} onValueChange={(value) => field.handleChange(value ? [value] : [])}>
          <SelectTrigger {...control} className="w-full"><SelectValue placeholder={choose} /></SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>{fixed.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
        </Select>
      </Labelled>
    );
  }
  const take = (typed: string) => {
    setText(typed);
    field.handleChange((several ? typed.split(',') : [typed]).map((one) => one.trim()).filter(Boolean));
  };
  return <Labelled label={label} error={error} id={control.id}><Input {...control} value={text} maxLength={several ? 1000 : NAME_LENGTH} autoComplete="off" onChange={(e) => take(e.target.value)} /></Labelled>;
}
