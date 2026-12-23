import type { MenuEntry, Program } from '@/modules/platform/types';

export type MenuGroup = MenuEntry & { programs: Program[] };
export type MenuArea = MenuEntry & { groups: MenuGroup[] };

/** The backend sends the screens in the order of the menu, each with its area and group. */
export function buildTree(programs: Program[]): MenuArea[] {
  const areas: MenuArea[] = [];
  for (const program of programs) {
    let area = areas.find((a) => a.code === program.area.code);
    if (!area) areas.push(area = { ...program.area, groups: [] });
    let group = area.groups.find((g) => g.code === program.group.code);
    if (!group) area.groups.push(group = { ...program.group, programs: [] });
    group.programs.push(program);
  }
  return areas;
}

/** Without accents and capitals, so "doi tac" finds "Đối tác". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');

/** The screens that hold every typed word in their own name or code, or in the name of a level above. */
export function searchPrograms(programs: Program[], text: string): Program[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return programs.filter((p) => {
    const names = plain([p.area.name, p.group.name, p.name, p.code].join(' '));
    return words.every((word) => names.includes(word));
  });
}
