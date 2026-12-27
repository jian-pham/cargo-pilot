import { shownCode } from '../navigation/address';
import { keyOf, parentOf, plain, type Row, rowsOf } from './tree';
import type { MenuNode } from './types';

/** A line of a list of programs as a tree. An area or a group is only a heading there, so it has no `program`. */
export type ProgramRow<P> = Row & { program?: P };
export const programKey = <P,>({ node }: ProgramRow<P>) => (node.kind === 'PROGRAM' ? node.code : keyOf(node));

/** The programs below their area and group, in the order of the menu. One that the menu does not know stands at the end, without a level. */
export function programRows<P extends { code: string; alias?: string | null; name: string }>(programs: P[], nodes: MenuNode[], open: ReadonlySet<string>, search: string, kept: ReadonlySet<string> = new Set()): ProgramRow<P>[] {
  const byCode = new Map(programs.map((program) => [program.code, program]));
  const inMenu = nodes.filter(({ kind, code }) => kind !== 'PROGRAM' || byCode.has(code));
  const known = new Set(inMenu.map(keyOf));
  const others = programs.filter((program) => !known.has(`PROGRAM:${program.code}`) && (kept.has(`PROGRAM:${program.code}`) || plain(`${shownCode(program)} ${program.name}`).includes(plain(search))));
  return [
    ...rowsOf(inMenu, open, search, null, kept).map((row) => ({ ...row, program: row.node.kind === 'PROGRAM' ? byCode.get(row.node.code) : undefined })),
    ...others.map((program) => ({ node: { ...NOWHERE, code: program.code, alias: program.alias, name: program.name }, depth: 0, children: 0, open: false, program })),
  ];
}
const NOWHERE: MenuNode = { kind: 'PROGRAM', code: '', parentCode: null, name: '', names: {}, icon: null, sortOrder: 0, hidden: false, own: false, changed: [], fixed: false, version: null };

/** Without the areas and groups that hold none of the programs. */
export function holding(nodes: MenuNode[], programs: { code: string }[]): MenuNode[] {
  const codes = new Set(programs.map(({ code }) => code));
  const kept = new Set<MenuNode>();
  for (const node of nodes) {
    if (node.kind !== 'PROGRAM' || !codes.has(node.code)) continue;
    for (let level: MenuNode | undefined = node; level && !kept.has(level); level = parentOf(nodes, level)) kept.add(level);
  }
  return nodes.filter((node) => kept.has(node));
}
