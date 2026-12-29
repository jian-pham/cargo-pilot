'use client';
import { CircleAlertIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { cn } from 'cn';
import { Badge } from '@/common/ui/badge';
import { Button } from '@/common/ui/button';
import type { RuleValues } from '../../types';
import { DraggedLine } from '../../components/DraggedLine';
import { MoveButtons } from '../../components/MoveButtons';

type Props = Omit<ComponentProps<typeof DraggedLine>, 'children'> & Pick<ComponentProps<typeof MoveButtons>, 'first' | 'last' | 'onMove'> & {
  rule: RuleValues; /** This version has no such field any more. */ missing: boolean; wrong: boolean; onOpen: () => void;
};

/** One rule in the list, which opens its values. */
export function RuleLine({ rule, missing, wrong, onOpen, first, last, onMove, ...line }: Props) {
  const t = useTranslations('programRules');
  const name = rule.name || t('unnamed');
  return (
    <DraggedLine {...line}>
      <Button variant="ghost" data-testid="open-rule" onClick={onOpen} className="
        h-auto min-w-0 flex-1 flex-wrap justify-start gap-x-2 gap-y-1 px-1 py-2 text-left whitespace-normal
      ">
        <span className={cn('font-medium', rule.state !== 'ON' && 'text-muted-foreground')}>{name}</span>
        <span className="text-muted-foreground">{rule.scope === 'ALL' ? t('allCompanies') : rule.companies.map((code) => code.toUpperCase()).join(', ')}</span>
        <Badge variant={rule.state === 'ON' ? 'default' : 'secondary'}>{t(`states.${rule.state}`)}</Badge>
        {missing && <Badge variant="destructive">{t('missing')}</Badge>}
        {wrong && <CircleAlertIcon role="img" aria-label={t('toCorrect')} className="size-4 shrink-0 text-destructive" />}
      </Button>
      <MoveButtons up={t('up', { name })} down={t('down', { name })} first={first} last={last} onMove={onMove} />
    </DraggedLine>
  );
}
