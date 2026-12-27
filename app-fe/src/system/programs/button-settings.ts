import type { Comparison, Condition, Otherwise, Place, Style } from '@/common/buttons/types';
import { OPEN_PROGRAM, PLACES } from '@/common/buttons/types';
import { type Named, tidyNames } from '@/common/menu/names';
import { tidyControls, wrongControl } from './new-program';
import type { Control, Program } from './types';

/** `id` is unique on its screen. `group` is the id of a group or empty, `icon` a name or `none`. */
export type ButtonValues = Named & {
  id: string; function: string; target: string; icon: string; style: Style; place: Place; group: string; shown: boolean;
  conditions: Condition[]; otherwise: Otherwise; reason: string; reasons: Named['names'];
};
export type ButtonGroup = Named & { id: string; menu: boolean };
/** What can be set for the buttons of one program, and what its page offers for them. */
export type ProgramButtons = {
  code: string; version: number; controls: Control[];
  /** Where its page draws buttons. None when this version has no such page. */
  places: Place[];
  /** Of a record, to ask in a condition. Without `values` it is any text. */
  fields: { name: string; values: string[] }[];
  functions: { name: string; places: Place[] }[];
  groups: ButtonGroup[];
  /** `code` is what roles are given, `standard` how the page brings it: null for one that was added. */
  buttons: { code: string; missing: boolean; values: ButtonValues; standard: ButtonValues | null }[];
};
/** What the form holds. */
export type Settings = { controls: Control[]; groups: ButtonGroup[]; buttons: ButtonValues[] };

const ID = /^[a-z][a-z-]{0,29}$/;
export const NO_ICON = 'none';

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

const swapped = <T,>(list: T[], a: number, b: number) => list.map((one, i) => (i === a ? list[b]! : i === b ? list[a]! : one));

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

/** Where a function can stand. One that this version does not have stays where it is. */
export const placesFor = (name: string, data: ProgramButtons): Place[] => (name === OPEN_PROGRAM ? data.places : data.functions.find((one) => one.name === name)?.places ?? []);

export const newButton = (place: Place): ButtonValues =>
  ({ id: '', function: OPEN_PROGRAM, target: '', name: '', names: {}, icon: NO_ICON, style: 'NORMAL', place, group: '', shown: true, conditions: [], otherwise: 'HIDDEN', reason: '', reasons: {} });

/** An id that no group has yet: `group`, `group-b`, and so on. An id has no digits. */
export function newGroup(groups: ButtonGroup[]): ButtonGroup {
  const ids = ['group', ...'bcdefghijklmnopqrstuvwxyz'].map((letter, i) => (i ? `group-${letter}` : letter));
  return { id: ids.find((id) => !groups.some((group) => group.id === id)) ?? '', name: '', names: {}, menu: false };
}

/** As many values as the comparison takes. */
export const valuesFor = (comparison: Comparison, values: string[]) => (comparison === 'EMPTY' || comparison === 'NOT_EMPTY' ? [] : comparison === 'ONE_OF' ? values : values.slice(0, 1));

/** As they are sent, without a group that lost its last button. Above a list there is no record, so no condition either. */
export const tidy = ({ controls, groups, buttons }: Settings): Settings => ({
  controls: tidyControls(controls),
  groups: groups.filter(({ id }) => buttons.some(({ group }) => group === id)).map((group) => ({ ...group, name: group.name.trim(), names: tidyNames(group.names) })),
  buttons: buttons.map((button) => ({
    ...button, id: button.id.trim(), name: button.name.trim(), names: tidyNames(button.names), reason: button.reason.trim(), reasons: tidyNames(button.reasons), conditions: button.place === 'LIST' ? [] : button.conditions,
  })),
});

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Whether a button of the page is no longer as the page brings it. */
export const isChanged = (now: ButtonValues, standard: ButtonValues | null | undefined) => !!standard && (Object.keys(standard) as (keyof ButtonValues)[]).some((key) => !isSame(now[key], standard[key]));

/** What is wrong, by the name of the field: keys of `fieldErrors`. The backend checks the same again, and more. */
export function problemsOf({ controls, groups, buttons }: Settings, others: Program[]): Record<string, string> {
  const wrong: Record<string, string | undefined> = {};
  controls.forEach((control, i) => {
    wrong[`controls[${i}].code`] = wrongControl(controls, i, others);
    wrong[`controls[${i}].name`] = control.name.trim() ? undefined : 'NotBlank';
  });
  const plain = controls.map(({ code }) => code.split(':')[1]);
  if (controls.length > 0 && !plain.includes('read')) wrong.controls = 'buttonRead';
  groups.forEach((group, i) => { if (buttons.some((button) => button.group === group.id) && !group.name.trim()) wrong[`groups[${i}].name`] = 'NotBlank'; });
  buttons.forEach((button, i) => {
    const field = `buttons[${i}]`;
    const id = button.id.trim();
    // The buttons of the page have a right of the same name, so only one that was added is compared with the rights: the backend does it.
    wrong[`${field}.id`] = !id ? 'NotBlank' : !ID.test(id) ? 'buttonId' : buttons.some((other, at) => at < i && other.id.trim() === id) ? 'codeUsed' : undefined;
    if (!button.name.trim()) wrong[`${field}.name`] = 'NotBlank';
    if (button.function === OPEN_PROGRAM && !button.target) wrong[`${field}.target`] = 'NotBlank';
    if (button.style === 'MAIN' && button.shown && buttons.some((other, at) => at < i && other.style === 'MAIN' && other.shown && other.place === button.place)) wrong[`${field}.style`] = 'oneMain';
    if (button.place === 'LIST') return;
    if (button.otherwise === 'GREY' && button.conditions.length > 0 && !button.reason.trim()) wrong[`${field}.reason`] = 'NotBlank';
    button.conditions.forEach(({ field: asked, comparison, values }, at) => {
      if (!asked) wrong[`${field}.conditions[${at}].field`] = 'NotBlank';
      if (comparison !== 'EMPTY' && comparison !== 'NOT_EMPTY' && !values.some((value) => value.trim())) wrong[`${field}.conditions[${at}].values`] = 'NotBlank';
    });
  });
  return Object.fromEntries(Object.entries(wrong).filter((one): one is [string, string] => one[1] !== undefined));
}
