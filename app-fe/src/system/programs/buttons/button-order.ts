import { type Place, PLACES } from '@/common/buttons/types';
import type { ButtonValues } from '../types';

/** One line of a place: a button, or a group with its buttons. `at` are their places among all. */
export type Line = { group: string; at: number[] };

/** In the order in which users see them: a group stands where its first button does. */
export function linesOf(buttons: ButtonValues[], place: Place): Line[] {
  const lines: Line[] = [];
  buttons.forEach((button, i) => {
    if (button.place !== place) return;
    const line = button.group ? lines.find(({ group }) => group === button.group) : undefined;
    if (line) line.at.push(i);
    else lines.push({ group: button.group, at: [i] });
  });
  return lines;
}

export const swapped = <T,>(list: T[], a: number, b: number) => list.map((one, i) => (i === a ? list[b]! : i === b ? list[a]! : one));

/** Moves a line of its place, a group with all of its buttons. */
export function moveLine(buttons: ButtonValues[], place: Place, line: number, by: 1 | -1): ButtonValues[] {
  return PLACES.flatMap((one) => {
    const lines = linesOf(buttons, one);
    return (one === place ? swapped(lines, line, line + by) : lines).flatMap(({ at }) => at.map((i) => buttons[i]!));
  });
}

/** Moves one inside its group. */
export const moveInGroup = (buttons: ButtonValues[], line: Line, at: number, by: 1 | -1) => swapped(buttons, line.at[at]!, line.at[at + by]!);

/** Puts one that was dragged before another one, and into its group, or at the end of a place. */
export function dropped(buttons: ButtonValues[], from: number, to: { place: Place; before?: number }): ButtonValues[] {
  const before = to.before === undefined ? undefined : buttons[to.before]!;
  if (from === to.before) return buttons;
  const rest = buttons.filter((_, i) => i !== from);
  const at = before ? rest.indexOf(before) : rest.length;
  return rest.toSpliced(at, 0, { ...buttons[from]!, place: to.place, group: before?.group ?? '' });
}
