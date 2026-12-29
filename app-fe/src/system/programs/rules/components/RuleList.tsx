'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { droppedRule, moveRule, placesOf } from '../rule-order';
import { ACTIONS, type ProgramRules, type RuleValues } from '../../types';
import { dropTarget } from '../../components/DraggedLine';
import { RuleLine } from './RuleLine';

type Props = { data: ProgramRules; rules: RuleValues[]; isWrong: (at: number) => boolean; onOpen: (at: number) => void; onChange: (rules: RuleValues[]) => void };

/** The rules in the order in which they run. One is moved among those that do the same, by dragging or with the arrows. */
export function RuleList({ data, rules, isWrong, onOpen, onChange }: Props) {
  const t = useTranslations('programRules');
  const [dragged, drag] = useState<number | null>(null);
  return ACTIONS.map((action) => {
    const places = placesOf(rules, action);
    const takes = dragged !== null && rules[dragged]!.action === action;
    return (
      <section key={action} data-testid={`rules-${action}`} aria-label={t(`groups.${action}`)} className="grid gap-2">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase">{t(`groups.${action}`)}</h3>
        {places.length === 0 && <p className="text-muted-foreground">{t('none')}</p>}
        <ul className="grid gap-2">
          {places.map((i, n) => {
            const rule = rules[i]!;
            const key = rule.id ?? `#${i}`;
            return (
              <RuleLine key={key} testId={`rule-${key}`} rule={rule} missing={data.rules.some((one) => one.missing && one.rule.id === rule.id)} wrong={isWrong(i)} onOpen={() => onOpen(i)}
                dragged={dragged === i} onDrag={(on) => drag(on ? i : null)} target={dropTarget(takes, () => { drag(null); onChange(droppedRule(rules, dragged!, i)); })}
                first={n === 0} last={n === places.length - 1} onMove={(by) => onChange(moveRule(rules, i, by))} />
            );
          })}
        </ul>
      </section>
    );
  });
}
