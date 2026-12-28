'use client';
import { ArrowDownIcon, ArrowUpIcon, CircleAlertIcon, GripVerticalIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type DragEvent, useState } from 'react';
import { cn } from 'cn';
import { Badge } from '@/common/ui/badge';
import { Button } from '@/common/ui/button';
import { ACTIONS, droppedRule, moveRule, placesOf, type ProgramRules, type RuleValues } from '../rule-settings';

type Props = { data: ProgramRules; rules: RuleValues[]; isWrong: (at: number) => boolean; onOpen: (at: number) => void; onChange: (rules: RuleValues[]) => void };

/** The rules in the order in which they run. One is moved among those that do the same, by dragging or with the arrows. */
export function RuleList({ data, rules, isWrong, onOpen, onChange }: Props) {
  const t = useTranslations('programRules');
  const [dragged, drag] = useState<number | null>(null);
  return ACTIONS.map((action) => {
    const places = placesOf(rules, action);
    return (
      <section key={action} data-testid={`rules-${action}`} aria-label={t(`groups.${action}`)} className="grid gap-2">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase">{t(`groups.${action}`)}</h3>
        {places.length === 0 && <p className="text-muted-foreground">{t('none')}</p>}
        <ul className="grid gap-2">
          {places.map((i, n) => {
            const rule = rules[i]!;
            const name = rule.name || t('unnamed');
            const takes = dragged !== null && rules[dragged]!.action === action;
            return (
              <li key={rule.id ?? `#${i}`} data-testid={`rule-${rule.id ?? `#${i}`}`} draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; drag(i); }} onDragEnd={() => drag(null)}
                {...(takes && { onDragOver: (e: DragEvent) => e.preventDefault(), onDrop: (e: DragEvent) => { e.preventDefault(); drag(null); onChange(droppedRule(rules, dragged, i)); } })}
                className={cn('flex items-center gap-1 rounded-md border border-border bg-card pl-1', dragged === i && 'opacity-50')}>
                <GripVerticalIcon aria-hidden className="size-4 shrink-0 cursor-grab text-muted-foreground" />
                <Button variant="ghost" data-testid="open-rule" onClick={() => onOpen(i)} className="
                  h-auto min-w-0 flex-1 flex-wrap justify-start gap-x-2 gap-y-1 px-1 py-2 text-left whitespace-normal
                ">
                  <span className={cn('font-medium', rule.state !== 'ON' && 'text-muted-foreground')}>{name}</span>
                  <span className="text-muted-foreground">{rule.scope === 'ALL' ? t('allCompanies') : rule.companies.map((code) => code.toUpperCase()).join(', ')}</span>
                  <Badge variant={rule.state === 'ON' ? 'default' : 'secondary'}>{t(`states.${rule.state}`)}</Badge>
                  {data.rules.some((one) => one.missing && one.rule.id === rule.id) && <Badge variant="destructive">{t('missing')}</Badge>}
                  {isWrong(i) && <CircleAlertIcon role="img" aria-label={t('toCorrect')} className="size-4 shrink-0 text-destructive" />}
                </Button>
                <Button variant="ghost" size="icon-sm" data-testid="action-up" disabled={n === 0} aria-label={t('up', { name })} title={t('up', { name })} onClick={() => onChange(moveRule(rules, i, -1))}><ArrowUpIcon aria-hidden /></Button>
                <Button variant="ghost" size="icon-sm" data-testid="action-down" disabled={n === places.length - 1} aria-label={t('down', { name })} title={t('down', { name })} onClick={() => onChange(moveRule(rules, i, 1))}><ArrowDownIcon aria-hidden /></Button>
              </li>
            );
          })}
        </ul>
      </section>
    );
  });
}
