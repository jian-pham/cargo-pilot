'use client';
import { ArrowLeftIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { NAME_LENGTH } from '@/common/menu/names';
import { Button } from '@/common/ui/button';
import { useCompanies } from '../../hooks';
import { RULE_COMPARISONS } from '../rule-settings';
import { type ProgramRules, type RuleValues, STATES } from '../../types';
import type { RulesFormApi } from '../useRulesForm';
import { ConditionsInput } from '../../components/ConditionsInput';
import { RuleAction } from './RuleAction';
import { RuleTools } from './RuleTools';

type Props = {
  form: RulesFormApi; data: ProgramRules; at: number; rules: RuleValues[]; change: (rules: RuleValues[]) => void;
  /** What is wrong with that field, for what has no box of its own. */
  refused: (name: string) => string | undefined; onBack: () => void;
};

/** All values of one rule. Nothing is saved by going back to the list. */
export function RuleEditor({ form, data, at, rules, change, refused, onBack }: Props) {
  const t = useTranslations('programRules');
  const common = useTranslations('common');
  const companies = useCompanies().data?.data ?? [];
  const rule = rules[at]!;
  const field = `rules[${at}]` as const;
  const put = (values: Partial<RuleValues>) => change(rules.map((one, i) => (i === at ? { ...one, ...values } : one)));
  // A company that is gone stays in the list, or it could not be taken away.
  const codes = [...new Set([...companies.map(({ code }) => code), ...rule.companies])];
  return (
    <div data-testid="rule-editor" className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" data-testid="action-all-rules" onClick={onBack}><ArrowLeftIcon aria-hidden />{t('all')}</Button>
        <span className="min-w-0 flex-1 truncate font-medium">{rule.name}</span>
        <Button variant="outline" size="sm" data-testid="action-delete-rule" onClick={() => { onBack(); change(rules.filter((_, i) => i !== at)); }}><Trash2Icon aria-hidden />{common('delete')}</Button>
      </div>
      {data.rules.some((one) => one.missing && one.rule.id === rule.id) && <Notice tone="warning">{t('missingText')}</Notice>}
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
      <ConditionsInput legend={t('when')} fields={data.fields} comparisons={RULE_COMPARISONS} conditions={rule.conditions}
        wrong={refused(`${field}.conditions`)} wrongAt={(i) => refused(`${field}.conditions[${i}]`)}
        inForm={(i, box) => <form.AppField name={`${field}.conditions[${i}].values`}>{() => box}</form.AppField>} onChange={(conditions) => put({ conditions })} />
      <RuleAction form={form} fields={data.fields} at={at} rule={rule} put={put} />
      <RuleTools data={data} rule={rule} put={put} />
    </div>
  );
}
