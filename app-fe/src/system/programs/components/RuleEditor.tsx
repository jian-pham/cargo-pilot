'use client';
import { ArrowLeftIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { NAME_LENGTH } from '@/common/menu/names';
import { Button } from '@/common/ui/button';
import { FieldError, FieldLegend, FieldSet } from '@/common/ui/field';
import { useFieldTexts } from '../button-texts';
import { ConditionLine } from './ConditionLine';
import { useCompanies } from '../hooks';
import { ACTIONS, fieldsFor, MESSAGE_LENGTH, type ProgramRules, RULE_COMPARISONS, type RuleValues, STATES, toForm, toRule } from '../rule-settings';
import type { RulesFormApi } from './RulesTab';
import { RuleTrial } from './RuleTrial';
import { RuleVersions } from './RuleVersions';

type Props = {
  form: RulesFormApi; data: ProgramRules; at: number; rules: RuleValues[]; change: (rules: RuleValues[]) => void;
  /** What is wrong with that field, for what has no box of its own. */
  refused: (name: string) => string | undefined; onBack: () => void;
};

/** All values of one rule. Nothing is saved by going back to the list. */
export function RuleEditor({ form, data, at, rules, change, refused, onBack }: Props) {
  const t = useTranslations('programRules');
  const conditions = useTranslations('programButtons');
  const common = useTranslations('common');
  const texts = useFieldTexts();
  const companies = useCompanies().data?.data ?? [];
  const [below, show] = useState<'trial' | 'versions' | null>(null);
  const rule = rules[at]!;
  const { id } = rule;
  const field = `rules[${at}]` as const;
  const put = (values: Partial<RuleValues>) => change(rules.map((one, i) => (i === at ? { ...one, ...values } : one)));
  const fields = fieldsFor(rule.action, data.fields, rule.field);
  // A company that is gone stays in the list, or it could not be taken away.
  const codes = [...new Set([...companies.map(({ code }) => code), ...rule.companies])];
  return (
    <div data-testid="rule-editor" className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" data-testid="action-all-rules" onClick={onBack}><ArrowLeftIcon aria-hidden />{t('all')}</Button>
        <span className="min-w-0 flex-1 truncate font-medium">{rule.name}</span>
        <Button variant="outline" size="sm" data-testid="action-delete-rule" onClick={() => { onBack(); change(rules.filter((_, i) => i !== at)); }}><Trash2Icon aria-hidden />{common('delete')}</Button>
      </div>
      {data.rules.some((one) => one.missing && one.rule.id === id) && <Notice tone="warning">{t('missingText')}</Notice>}
      <form.AppField name={`${field}.name`}>{(input) => <input.TextInput label={t('name')} maxLength={NAME_LENGTH} autoComplete="off" />}</form.AppField>
      <div className="grid items-start gap-4 @md:grid-cols-2">
        <form.AppField name={`${field}.state`}>{(input) => <input.RadioInput label={t('state')} options={STATES.map((state) => ({ value: state, label: t(`states.${state}`) }))} />}</form.AppField>
        <form.AppField name={`${field}.scope`}>{(input) => <input.RadioInput label={t('companies')} options={(['ALL', 'SOME'] as const).map((one) => ({ value: one, label: t(`scopes.${one}`) }))} />}</form.AppField>
      </div>
      {rule.scope === 'SOME' && (
        <form.AppField name={`${field}.companies`}>
          {(input) => <input.CheckListInput label={t('chosenCompanies')} options={codes.map((code) => ({ value: code, label: `${companies.find((one) => one.code === code)?.name ?? ''} (${code.toUpperCase()})`.trim() }))} />}
        </form.AppField>
      )}
      <FieldSet data-testid="conditions" className="grid gap-3">
        <FieldLegend variant="label">{t('when')}</FieldLegend>
        {rule.conditions.map((condition, i) => (
          <ConditionLine key={i} fields={data.fields} comparisons={RULE_COMPARISONS} i={i} condition={condition} wrong={refused(`${field}.conditions[${i}]`)}
            inForm={(box) => <form.AppField name={`${field}.conditions[${i}].values`}>{() => box}</form.AppField>}
            onChange={(next) => put({ conditions: next ? rule.conditions.with(i, next) : rule.conditions.filter((_, one) => one !== i) })} />
        ))}
        {refused(`${field}.conditions`) && <FieldError>{refused(`${field}.conditions`)}</FieldError>}
        <Button variant="outline" size="sm" className="justify-self-start" data-testid="action-add-condition" disabled={data.fields.length === 0 || rule.conditions.length >= 10}
          onClick={() => put({ conditions: [...rule.conditions, { field: data.fields[0]!.name, comparison: 'IS', values: [] }] })}><PlusIcon aria-hidden />{conditions('addCondition')}</Button>
      </FieldSet>
      <div className="grid items-start gap-4 @md:grid-cols-2">
        <form.AppField name={`${field}.action`} listeners={{ onChange: ({ value }) => { if (value === 'FILL' && !data.fields.some(({ name, fill }) => fill && name === rule.field)) put({ action: value, field: data.fields.find(({ fill }) => fill)?.name ?? '' }); } }}>
          {(input) => <input.SelectInput label={t('then')} options={ACTIONS.map((action) => ({ value: action, label: t(`actions.${action}`) }))} />}
        </form.AppField>
        <form.AppField name={`${field}.field`}>{(input) => <input.SelectInput label={t(rule.action === 'FILL' ? 'filledField' : 'atField')} options={fields.map((name) => ({ value: name, label: texts.field(name) }))} />}</form.AppField>
        {rule.action === 'FILL' ? (
          <form.AppField name={`${field}.value`}>{(input) => <input.TextInput label={t('value')} className="@md:col-span-2" autoComplete="off" />}</form.AppField>
        ) : (
          <>
            <form.AppField name={`${field}.message`}>{(input) => <input.TextInput label={t('message')} className="@md:col-span-2" maxLength={MESSAGE_LENGTH} autoComplete="off" />}</form.AppField>
            <form.AppField name={`${field}.messages`}>{(input) => <input.NamesInput label={t('otherMessages')} className="@md:col-span-2" maxLength={MESSAGE_LENGTH} />}</form.AppField>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" data-testid="action-open-trial" aria-expanded={below === 'trial'} onClick={() => show(below === 'trial' ? null : 'trial')}>{t('trial.open')}</Button>
        {id !== null && <Button variant="outline" size="sm" data-testid="action-open-versions" aria-expanded={below === 'versions'} onClick={() => show(below === 'versions' ? null : 'versions')}>{t('versions.open')}</Button>}
      </div>
      {below === 'trial' && <RuleTrial program={data.code} fields={data.fields} rule={toRule(rule)} />}
      {below === 'versions' && id !== null && <RuleVersions program={data.code} id={id} now={toRule(rule)} onUse={(old) => put(toForm({ ...old, id }))} />}
    </div>
  );
}
