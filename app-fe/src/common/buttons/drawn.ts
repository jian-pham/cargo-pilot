import { type Condition, type Functions, OPEN_PROGRAM, type Place, type ScreenButton } from './types';

const textOf = (value: unknown) => (value === null || value === undefined ? '' : String(value));

/** Whether all of them are true of the record. */
export const meets = (conditions: Condition[], record: object) => conditions.every(({ field, comparison, values }) => {
  const value = textOf((record as Record<string, unknown>)[field]);
  switch (comparison) {
    case 'IS': case 'ONE_OF': return values.includes(value);
    case 'IS_NOT': return !values.includes(value);
    case 'EMPTY': return value === '';
    case 'NOT_EMPTY': return value !== '';
  }
});

export type Drawn = { button: ScreenButton; run: () => void; disabled: boolean; /** Why it is grey. */ reason?: string };

/** The buttons of one place, for this record. One whose function this version does not have is left out. */
export function drawn(buttons: ScreenButton[], place: Place, functions: Functions, openProgram: (code: string) => void, record: object = {}): Drawn[] {
  return buttons.filter((button) => button.place === place).flatMap((button) => {
    const found = button.function === OPEN_PROGRAM ? { run: () => openProgram(button.target) } : functions[button.function];
    const met = meets(button.conditions, record);
    if (!found || (!met && button.otherwise === 'HIDDEN')) return [];
    return [{ button, run: found.run, disabled: !met || (found as Functions[string]).disabled === true, reason: met ? undefined : button.reason }];
  });
}

/** Those of one group together, where its first one stands. */
export function grouped(all: Drawn[]): Drawn[][] {
  const groups = new Map<string, Drawn[]>();
  for (const one of all) {
    const key = one.button.group ? `group ${one.button.group.id}` : one.button.id;
    groups.set(key, [...(groups.get(key) ?? []), one]);
  }
  return [...groups.values()];
}
