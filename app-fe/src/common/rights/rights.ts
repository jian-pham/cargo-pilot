import type { RoleControl } from './types';

/** The control that opens the screen of this one. */
const openingOf = (code: string) => `${code.split(':')[0]}:read`;

/**
 * The chosen controls after one box was changed, in the order of the table. Doing something on a screen includes opening it, so the backend
 * would add that right by itself; here it is seen at once. Without it, the others of the screen go too.
 */
export function toggle(controls: RoleControl[], chosen: string[], code: string, checked: boolean): string[] {
  const opening = openingOf(code);
  const next = new Set(chosen);
  if (checked) next.add(code).add(opening);
  else for (const other of code === opening ? chosen.filter((one) => openingOf(one) === opening) : [code]) next.delete(other);
  return controls.map((control) => control.code).filter((one) => next.has(one));
}
