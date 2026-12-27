import { COMPARISONS, type Comparison, type Condition } from '@/common/buttons/types';
import type { Moment } from '@/common/api/moment';
import { type Named, tidyNames } from '@/common/menu/names';
import { swapped } from './button-settings';
import { type AskedField, takesValues } from './conditions';

/** In the order in which they run (02-design/logic.md). */
export const ACTIONS = ['FILL', 'REFUSE', 'WARN'] as const;
export type Action = (typeof ACTIONS)[number];
export const STATES = ['ON', 'OFF', 'DRAFT'] as const;
export const RULE_COMPARISONS: readonly Comparison[] = [...COMPARISONS, 'CHANGED'];
export const MESSAGE_LENGTH = 200;

/** As the backend has it. `companies` is null for all of them, `value` is for filling in, and `message` for the other two. */
export type Rule = {
  id: number | null; name: string; state: (typeof STATES)[number]; companies: string[] | null; conditions: Condition[]; action: Action; field: string;
  value: string | null; message: string | null; messages: Named['names'];
};
export type RuleField = AskedField & { fill: boolean };
/** The rules of one program, and what its record offers for them. `setAt`: the program whose rules count here, when that is another one. */
export type ProgramRules = { code: string; number: number; setAt: string | null; fields: RuleField[]; rules: { missing: boolean; rule: Rule }[] };
/** `rule` as it was from then on, or null when it was deleted. */
export type RuleVersion = { number: number; time: Moment; by: string; rule: Rule | null };
export type Trial = { rule: Rule; before: Record<string, string> | null; now: Record<string, string> };
export type TrialAnswer = { met: boolean; value: string | null; message: string | null };

/** What the form holds: every box has a text, and the choice between all companies and some is a field of its own. */
export type RuleValues = Omit<Rule, 'companies' | 'value' | 'message'> & { scope: 'ALL' | 'SOME'; companies: string[]; value: string; message: string };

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

/** The places of the rules with this action among all. */
export const placesOf = (rules: RuleValues[], action: Action) => rules.flatMap((rule, i) => (rule.action === action ? [i] : []));

/** Moves one before or after its neighbour with the same action. */
export function moveRule(rules: RuleValues[], at: number, by: 1 | -1): RuleValues[] {
  const places = placesOf(rules, rules[at]!.action);
  return swapped(rules, at, places[places.indexOf(at) + by]!);
}

/** Puts one that was dragged before another one with the same action. The others keep their places, so that nothing counts as changed when it is dragged back. */
export function droppedRule(rules: RuleValues[], from: number, before: number): RuleValues[] {
  if (from === before) return rules;
  const places = placesOf(rules, rules[from]!.action);
  const rest = places.filter((i) => i !== from);
  const order = rest.toSpliced(rest.indexOf(before), 0, from);
  return rules.map((rule, i) => (places.includes(i) ? rules[order[places.indexOf(i)]!]! : rule));
}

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
