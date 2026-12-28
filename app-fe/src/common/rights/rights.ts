import type { Place, Places, RoleControl } from './types';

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

/** The same as changing each of these boxes. */
export const toggleAll = (controls: RoleControl[], chosen: string[], some: RoleControl[], checked: boolean) =>
  some.reduce((now, { code }) => toggle(controls, now, code, checked), chosen);

/** How many of these boxes are ticked, as the box of what holds them shows it. */
export function stateOf(some: RoleControl[], chosen: string[]): 'all' | 'some' | 'none' {
  const ticked = some.filter(({ code }) => chosen.includes(code)).length;
  return ticked === 0 ? 'none' : ticked === some.length ? 'all' : 'some';
}

/** A screen with its controls, or an area or group with those of every screen below it. */
export type RightsRow = { key: string; kind: 'AREA' | 'GROUP' | 'PROGRAM'; code: string; name: string; depth: number; controls: RoleControl[] };

/**
 * Areas, groups and screens in the order of the controls, which is that of the menu. A screen without a place, because this user cannot open
 * it or it has none yet, stands at the end below no level: its code would say where it stood once, not where it stands.
 */
export function rowsOf(controls: RoleControl[], places: Places, other: string): RightsRow[] {
  const screens = new Map<string, RightsRow>();
  for (const control of controls) {
    const code = control.programCode ?? '';
    if (!screens.has(code)) screens.set(code, { key: code, kind: 'PROGRAM', code, name: control.programName ?? other, depth: places.has(code) ? 2 : 0, controls: [] });
    screens.get(code)!.controls.push(control);
  }
  const areas = new Map<string, { level: Place['area']; groups: Map<string, { level: Place['group']; screens: RightsRow[] }> }>();
  for (const screen of screens.values()) {
    const place = places.get(screen.code);
    if (!place) continue;
    const { area, group } = place;
    if (!areas.has(area.code)) areas.set(area.code, { level: area, groups: new Map() });
    const { groups } = areas.get(area.code)!;
    if (!groups.has(group.code)) groups.set(group.code, { level: group, screens: [] });
    groups.get(group.code)!.screens.push(screen);
  }
  const heading = (kind: 'AREA' | 'GROUP', key: string, { code, name }: Place['area'], below: RightsRow[]): RightsRow =>
    ({ key, kind, code, name, depth: kind === 'AREA' ? 0 : 1, controls: below.flatMap((row) => row.controls) });
  return [
    ...[...areas.values()].flatMap(({ level: area, groups }) => [
      heading('AREA', `AREA:${area.code}`, area, [...groups.values()].flatMap(({ screens }) => screens)),
      ...[...groups.values()].flatMap(({ level, screens }) => [heading('GROUP', `GROUP:${area.code}:${level.code}`, level, screens), ...screens]),
    ]),
    ...[...screens.values()].filter(({ depth }) => depth === 0),
  ];
}
