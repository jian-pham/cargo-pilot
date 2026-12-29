'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { OPEN_PROGRAM, type Place, PLACES } from '@/common/buttons/types';
import { dropped, type Line, linesOf, moveInGroup, moveLine } from '../button-order';
import { placesFor } from '../button-settings';
import { useFunctionName } from '../button-texts';
import { useProgramNames } from '../../hooks';
import type { ButtonValues, ProgramButtons, Settings } from '../../types';
import { ButtonLine } from './ButtonLine';
import { dropTarget } from '../../components/DraggedLine';
import { MoveButtons } from '../../components/MoveButtons';

type Props = { data: ProgramButtons; values: Settings; isWrong: (field: string) => boolean; onOpen: (at: number) => void; onChange: (buttons: ButtonValues[]) => void };
type Move = (by: 1 | -1) => void;

/** The buttons by place and group, in the order in which users see them. They are moved by dragging, or with the arrows. */
export function ButtonList({ data, values: { groups, buttons }, isWrong, onOpen, onChange }: Props) {
  const t = useTranslations('programButtons');
  const functionName = useFunctionName();
  const programName = useProgramNames();
  const [dragged, drag] = useState<number | null>(null);
  const target = (to: { place: Place; before?: number }) => {
    const takes = dragged !== null && (buttons[dragged]!.place === to.place || placesFor(buttons[dragged]!.function, data).includes(to.place));
    return dropTarget(takes, () => { drag(null); onChange(dropped(buttons, dragged!, to)); });
  };
  const lineOf = (i: number, first: boolean, last: boolean, onMove: Move) => {
    const button = buttons[i]!;
    return (
      <ButtonLine key={i} button={button} at={i} saved={data.buttons.find(({ values }) => values.id === button.id)}
        does={`${functionName(button.function)}${button.function === OPEN_PROGRAM && button.target ? `: ${programName(button.target)}` : ''}`}
        dragged={dragged === i} onDrag={(on) => drag(on ? i : null)} target={target({ place: button.place, before: i })}
        wrong={isWrong(`buttons[${i}]`)} onOpen={() => onOpen(i)} first={first} last={last} onMove={onMove} />
    );
  };
  const groupOf = (line: Line, first: boolean, last: boolean, onMove: Move) => {
    const name = groups.find(({ id }) => id === line.group)?.name || t('unnamed');
    return (
      <li key={`group ${line.group}`} data-testid={`group-${line.group}`} className="grid gap-2 rounded-md bg-sunken p-2">
        <div className="flex items-center gap-1">
          <span className="flex-1 px-1">{t('groupOf', { name })}</span>
          <MoveButtons testId={`-${line.group}`} up={t('up', { name })} down={t('down', { name })} first={first} last={last} onMove={onMove} />
        </div>
        <ul className="grid gap-2">{line.at.map((i, at) => lineOf(i, at === 0, at === line.at.length - 1, (by) => onChange(moveInGroup(buttons, line, at, by))))}</ul>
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
            const move: Move = (by) => onChange(moveLine(buttons, place, n, by));
            return line.group ? groupOf(line, first, last, move) : lineOf(line.at[0]!, first, last, move);
          })}
        </ul>
      </section>
    );
  });
}
