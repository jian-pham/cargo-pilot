import { OPEN_PROGRAM, type Place } from '@/common/buttons/types';
import { tidyNames } from '@/common/menu/names';
import { tidyControls } from '../rights';
import type { ButtonGroup, ButtonValues, ProgramButtons, Settings } from '../types';

export const NO_ICON = 'none';

/** Where a function can stand. One that this version does not have stays where it is. */
export const placesFor = (name: string, data: ProgramButtons): Place[] => (name === OPEN_PROGRAM ? data.places : data.functions.find((one) => one.name === name)?.places ?? []);

export const newButton = (place: Place): ButtonValues =>
  ({ id: '', function: OPEN_PROGRAM, target: '', name: '', names: {}, icon: NO_ICON, style: 'NORMAL', place, group: '', shown: true, conditions: [], otherwise: 'HIDDEN', reason: '', reasons: {} });

/** An id that no group has yet: `group`, `group-b`, and so on. An id has no digits. */
export function newGroup(groups: ButtonGroup[]): ButtonGroup {
  const ids = ['group', ...'bcdefghijklmnopqrstuvwxyz'].map((letter, i) => (i ? `group-${letter}` : letter));
  return { id: ids.find((id) => !groups.some((group) => group.id === id)) ?? '', name: '', names: {}, menu: false };
}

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
