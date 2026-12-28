'use client';
import { ArrowDownIcon, ArrowUpIcon, CircleAlertIcon, EyeOffIcon, GripVerticalIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type DragEvent, useState } from 'react';
import { cn } from 'cn';
import { BUTTON_ICONS } from '@/common/buttons/icons';
import { OPEN_PROGRAM, PLACES } from '@/common/buttons/types';
import { Badge } from '@/common/ui/badge';
import { Button } from '@/common/ui/button';
import { type ButtonValues, dropped, isChanged, linesOf, moveInGroup, moveLine, placesFor, type ProgramButtons, type Settings } from '../button-settings';
import { useFunctionName } from '../button-texts';
import { useProgramNames } from '../hooks';

type Props = { data: ProgramButtons; values: Settings; isWrong: (field: string) => boolean; onOpen: (at: number) => void; onChange: (buttons: ButtonValues[]) => void };

/** The buttons by place and group, in the order in which users see them. They are moved by dragging, or with the arrows. */
export function ButtonList({ data, values: { groups, buttons }, isWrong, onOpen, onChange }: Props) {
  const t = useTranslations('programButtons');
  const functionName = useFunctionName();
  const programName = useProgramNames();
  const [dragged, drag] = useState<number | null>(null);
  const target = (to: { place: ButtonValues['place']; before?: number }) => {
    const takes = dragged !== null && (buttons[dragged]!.place === to.place || placesFor(buttons[dragged]!.function, data).includes(to.place));
    return takes ? {
      onDragOver: (e: DragEvent) => e.preventDefault(),
      onDrop: (e: DragEvent) => { e.preventDefault(); drag(null); onChange(dropped(buttons, dragged, to)); },
    } : {};
  };
  const arrows = (name: string, key: string, first: boolean, last: boolean, move: (by: 1 | -1) => void) => (
    <>
      <Button variant="ghost" size="icon-sm" data-testid={`action-up-${key}`} disabled={first} aria-label={t('up', { name })} title={t('up', { name })} onClick={() => move(-1)}><ArrowUpIcon aria-hidden /></Button>
      <Button variant="ghost" size="icon-sm" data-testid={`action-down-${key}`} disabled={last} aria-label={t('down', { name })} title={t('down', { name })} onClick={() => move(1)}><ArrowDownIcon aria-hidden /></Button>
    </>
  );
  const row = (i: number, first: boolean, last: boolean, move: (by: 1 | -1) => void) => {
    const button = buttons[i]!;
    const saved = data.buttons.find(({ values }) => values.id === button.id);
    const Icon = BUTTON_ICONS[button.icon];
    const name = button.name || button.id || t('unnamed');
    return (
      <li key={i} data-testid={`button-${button.id || `#${i}`}`} draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; drag(i); }} onDragEnd={() => drag(null)} {...target({ place: button.place, before: i })}
        className={cn('flex items-center gap-1 rounded-md border border-border bg-card pl-1', dragged === i && 'opacity-50')}>
        <GripVerticalIcon aria-hidden className="size-4 shrink-0 cursor-grab text-muted-foreground" />
        <Button variant="ghost" data-testid={`open-button-${button.id || `#${i}`}`} onClick={() => onOpen(i)} className="
          h-auto min-w-0 flex-1 flex-wrap justify-start gap-x-2 gap-y-1 px-1 py-2 text-left whitespace-normal
        ">
          {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
          <span className={cn('font-medium', !button.shown && 'text-muted-foreground')}>{name}</span>
          <span className="text-muted-foreground">{functionName(button.function)}{button.function === OPEN_PROGRAM && button.target && `: ${programName(button.target)}`}</span>
          {!button.shown && <Badge variant="secondary"><EyeOffIcon aria-hidden />{t('notShown')}</Badge>}
          {isChanged(button, saved?.standard) && <Badge variant="outline">{t('changed')}</Badge>}
          {saved?.missing && <Badge variant="destructive">{t('missing')}</Badge>}
          {isWrong(`buttons[${i}]`) && <CircleAlertIcon role="img" aria-label={t('toCorrect')} className="size-4 shrink-0 text-destructive" />}
        </Button>
        {arrows(name, button.id || `#${i}`, first, last, move)}
      </li>
    );
  };
  return PLACES.filter((place) => data.places.includes(place) || buttons.some((button) => button.place === place)).map((place) => {
    const lines = linesOf(buttons, place);
    return (
      <section key={place} data-testid={`place-${place}`} aria-label={t(`places.${place}`)} className="grid gap-2" {...target({ place })}>
        <h3 className="text-xs font-semibold text-muted-foreground uppercase">{t(`places.${place}`)}</h3>
        {lines.length === 0 && <p className="text-muted-foreground">{t('none')}</p>}
        <ul className="grid gap-2" onDrop={(e) => e.stopPropagation()}>
          {lines.map((line, n) => {
            const [first, last] = [n === 0, n === lines.length - 1];
            const move = (by: 1 | -1) => onChange(moveLine(buttons, place, n, by));
            if (!line.group) return row(line.at[0]!, first, last, move);
            const group = groups.find(({ id }) => id === line.group);
            const name = group?.name || t('unnamed');
            return (
              <li key={`group ${line.group}`} data-testid={`group-${line.group}`} className="grid gap-2 rounded-md bg-sunken p-2">
                <div className="flex items-center gap-1">
                  <span className="flex-1 px-1">{t('groupOf', { name })}</span>
                  {arrows(name, line.group, first, last, move)}
                </div>
                <ul className="grid gap-2">{line.at.map((i, at) => row(i, at === 0, at === line.at.length - 1, (by) => onChange(moveInGroup(buttons, line, at, by))))}</ul>
              </li>
            );
          })}
        </ul>
      </section>
    );
  });
}
