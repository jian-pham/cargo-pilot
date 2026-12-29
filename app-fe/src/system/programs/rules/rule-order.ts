import { swapped } from '../buttons/button-order';
import type { Action, RuleValues } from '../types';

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
