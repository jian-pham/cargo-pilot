'use client';
import { useTranslations } from 'next-intl';
import { useFieldTexts } from '../../buttons/button-texts';
import { fieldsFor, MESSAGE_LENGTH } from '../rule-settings';
import { type Action, ACTIONS, type RuleField, type RuleValues } from '../../types';
import type { RulesFormApi } from '../useRulesForm';

type Props = { form: RulesFormApi; fields: RuleField[]; at: number; rule: RuleValues; put: (values: Partial<RuleValues>) => void };

/** What a rule does when its conditions are met: it fills in a field, or says something at one. */
export function RuleAction({ form, fields, at, rule, put }: Props) {
  const t = useTranslations('programRules');
  const texts = useFieldTexts();
  const field = `rules[${at}]` as const;
  /** Not every field can be filled in, so another one may have to be chosen with the action. */
  const follow = (action: Action) => {
    if (action === 'FILL' && !fields.some(({ name, fill }) => fill && name === rule.field)) put({ action, field: fields.find(({ fill }) => fill)?.name ?? '' });
  };
  return (
    <div className="grid items-start gap-4 @md:grid-cols-2">
      <form.AppField name={`${field}.action`} listeners={{ onChange: ({ value }) => follow(value) }}>
        {(input) => <input.SelectInput label={t('then')} options={ACTIONS.map((action) => ({ value: action, label: t(`actions.${action}`) }))} />}
      </form.AppField>
      <form.AppField name={`${field}.field`}>
        {(input) => <input.SelectInput label={t(rule.action === 'FILL' ? 'filledField' : 'atField')} options={fieldsFor(rule.action, fields, rule.field).map((name) => ({ value: name, label: texts.field(name) }))} />}
      </form.AppField>
      {rule.action === 'FILL' ? (
        <form.AppField name={`${field}.value`}>{(input) => <input.TextInput label={t('value')} className="@md:col-span-2" autoComplete="off" />}</form.AppField>
      ) : (
        <>
          <form.AppField name={`${field}.message`}>{(input) => <input.TextInput label={t('message')} className="@md:col-span-2" maxLength={MESSAGE_LENGTH} autoComplete="off" />}</form.AppField>
          <form.AppField name={`${field}.messages`}>{(input) => <input.NamesInput label={t('otherMessages')} className="@md:col-span-2" maxLength={MESSAGE_LENGTH} />}</form.AppField>
        </>
      )}
    </div>
  );
}
