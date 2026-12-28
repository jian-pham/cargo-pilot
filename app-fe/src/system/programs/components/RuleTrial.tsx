'use client';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { ApiFailure } from '@/common/api/http';
import { Notice } from '@/common/components/Notice';
import { FailureNotice } from '@/common/components/SaveFailure';
import { Button } from '@/common/ui/button';
import { Checkbox } from '@/common/ui/checkbox';
import { Field, FieldLabel } from '@/common/ui/field';
import { Input } from '@/common/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { useFieldTexts } from '../button-texts';
import { useTryRule } from '../hooks';
import type { Rule, RuleField } from '../rule-settings';

type Values = Record<string, string>;

/** What the rule would do, as it stands in the form, to values that are typed here. They are of no real record, and nothing is saved. */
export function RuleTrial({ program, fields, rule }: { program: string; fields: RuleField[]; rule: Rule }) {
  const t = useTranslations('programRules');
  const texts = useFieldTexts();
  const id = useId();
  const attempt = useTryRule(program);
  const [stored, setStored] = useState(false);
  // A yes or no is never empty.
  const [values, setValues] = useState<{ before: Values; now: Values }>(() => {
    const empty = Object.fromEntries(fields.map((field) => [field.name, field.values.at(-1) ?? '']));
    return { before: empty, now: empty };
  });
  const sent = { rule, before: stored ? values.before : null, now: values.now };
  // An answer is about what was sent, so it goes as soon as anything is changed.
  const isOfNow = JSON.stringify(attempt.variables) === JSON.stringify(sent);
  const answer = isOfNow ? attempt.data?.data : undefined;
  const run = () => attempt.mutate(sent);
  const box = (side: 'before' | 'now', { name, values: fixed }: RuleField) => {
    const take = (value: string) => setValues((had) => ({ ...had, [side]: { ...had[side], [name]: value } }));
    const label = `${texts.field(name)}, ${t(`trial.${side}`)}`;
    const items = fixed.map((value) => ({ value, label: texts.value(value) }));
    return fixed.length > 0 ? (
      <Select items={items} value={values[side][name]!} onValueChange={(value) => { if (value) take(value); }}>
        <SelectTrigger aria-label={label} data-testid={`trial-${side}-${name}`} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>{items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
      </Select>
    ) : (
      // Enter would save the form around it.
      <Input aria-label={label} data-testid={`trial-${side}-${name}`} value={values[side][name]} autoComplete="off" onChange={(e) => take(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } }} />
    );
  };
  const refused = attempt.error instanceof ApiFailure ? attempt.error.error.fields : [];
  return (
    <section data-testid="rule-trial" aria-label={t('trial.open')} className="grid gap-3 rounded-md bg-sunken p-3">
      <p className="text-muted-foreground">{t('trial.text')}</p>
      <Field orientation="horizontal">
        <Checkbox id={id} data-testid="trial-stored" checked={stored} onCheckedChange={(checked) => setStored(checked)} />
        <FieldLabel htmlFor={id}>{t('trial.stored')}</FieldLabel>
      </Field>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-4 gap-y-2">
        <span />
        <span className="text-muted-foreground">{stored && t('trial.before')}</span>
        <span className="text-muted-foreground">{t('trial.now')}</span>
        {fields.map((field) => (
          <div key={field.name} className="col-span-3 grid grid-cols-subgrid items-center">
            <span>{texts.field(field.name)}</span>
            {stored ? box('before', field) : <span />}
            {box('now', field)}
          </div>
        ))}
      </div>
      <Button size="sm" className="justify-self-start" data-testid="action-try" disabled={attempt.isPending} onClick={run}>{t('trial.run')}</Button>
      {isOfNow && attempt.isError && (refused.length > 0
        ? <Notice tone="error">{t('trial.ruleWrong', { problems: refused.map(({ message }) => message).join(' ') })}</Notice> : <FailureNotice error={attempt.error} />)}
      {answer && (
        <div data-testid="trial-answer">
          {!answer.met ? <Notice tone="info">{t('trial.nothing')}</Notice>
            : rule.action === 'FILL' ? <Notice tone="success">{t('trial.FILL', { field: texts.field(rule.field), value: answer.value ?? '' })}</Notice>
              : <Notice tone={rule.action === 'WARN' ? 'warning' : 'error'}>{t(`trial.${rule.action}`, { field: texts.field(rule.field), message: answer.message ?? '' })}</Notice>}
        </div>
      )}
    </section>
  );
}
