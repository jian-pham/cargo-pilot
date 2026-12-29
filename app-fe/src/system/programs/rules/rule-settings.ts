import { COMPARISONS, type Comparison } from '@/common/buttons/types';
import { tidyNames } from '@/common/menu/names';
import { takesValues } from '../conditions';
import type { Action, Rule, RuleField, RuleValues } from '../types';

export const RULE_COMPARISONS: readonly Comparison[] = [...COMPARISONS, 'CHANGED'];
export const MESSAGE_LENGTH = 200;

export const toForm = ({ companies, value, message, ...rule }: Rule): RuleValues =>
  ({ ...rule, scope: companies ? 'SOME' : 'ALL', companies: companies ?? [], value: value ?? '', message: message ?? '' });

/** As it is sent, without what its action does not have. */
export const toRule = ({ scope, companies, value, message, messages, name, ...rule }: RuleValues): Rule => {
  const fills = rule.action === 'FILL';
  return {
    ...rule, name: name.trim(), companies: scope === 'ALL' ? null : companies,
    value: fills ? value.trim() : null, message: fills ? null : message.trim(), messages: fills ? {} : tidyNames(messages),
  };
};

/** A draft, so that a rule that is half typed never counts. */
export const newRule = (fields: RuleField[]): RuleValues =>
  ({ id: null, name: '', state: 'DRAFT', scope: 'ALL', companies: [], conditions: [], action: 'REFUSE', field: fields[0]?.name ?? '', value: '', message: '', messages: {} });

/** Fields for this action. One that this version does not have stays to be read. */
export const fieldsFor = (action: Action, fields: RuleField[], chosen: string) =>
  [...new Set([...fields.filter(({ fill }) => fill || action !== 'FILL').map(({ name }) => name), ...(chosen ? [chosen] : [])])];

/** The key order of what was stored may differ from ours. */
const text = (rule: Rule) => JSON.stringify([rule.name, rule.state, rule.companies && [...rule.companies].sort(), rule.conditions.map(({ field, comparison, values }) => [field, comparison, values]), rule.action, rule.field, rule.value, rule.message,
  Object.entries(rule.messages).sort()]);
export const isSameRule = (a: Rule, b: Rule) => text(a) === text(b);

/** Those that stop saves from now on, and did not in the same way before. */
export const newlyRefusing = (rules: Rule[], had: Rule[]) =>
  rules.filter((rule) => rule.action === 'REFUSE' && rule.state === 'ON' && !had.some((one) => one.id === rule.id && isSameRule(one, rule)));

/** What is wrong, by the name of the field: keys of `fieldErrors`. The backend checks the same again, and more. */
export function problemsOfRules(rules: RuleValues[]): Record<string, string> {
  const wrong: Record<string, string> = {};
  rules.forEach((rule, i) => {
    const at = `rules[${i}]`;
    if (!rule.name.trim()) wrong[`${at}.name`] = 'NotBlank';
    if (rule.scope === 'SOME' && rule.companies.length === 0) wrong[`${at}.companies`] = 'NotEmpty';
    if (!rule.field) wrong[`${at}.field`] = 'NotBlank';
    if (rule.action === 'FILL' && !rule.value.trim()) wrong[`${at}.value`] = 'NotBlank';
    if (rule.action !== 'FILL' && !rule.message.trim()) wrong[`${at}.message`] = 'NotBlank';
    if (rule.action !== 'FILL' && rule.conditions.length === 0) wrong[`${at}.conditions`] = 'conditionNeeded';
    rule.conditions.forEach(({ comparison, values }, n) => {
      if (takesValues(comparison) && !values.some((value) => value.trim())) wrong[`${at}.conditions[${n}].values`] = 'NotBlank';
    });
  });
  return wrong;
}
