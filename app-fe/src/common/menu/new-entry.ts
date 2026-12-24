import { childrenOf, inserted, keyOf, parentKeyOf, parentOf, type Row } from './tree';
import type { MenuChange, MenuNode } from './types';

/** Where a new area or group goes: right behind `after`, or at the end of its level. */
export type NewEntry = { kind: 'AREA' | 'GROUP'; parentCode: string | null; after: MenuNode | null };

/** For the row that is chosen: into an area, beside a group. A program has a list of its own, so on one it is beside its group. Without a row it is an area. */
export function newEntryAt(nodes: MenuNode[], chosen: MenuNode | undefined): NewEntry {
  const beside = chosen?.kind === 'PROGRAM' ? parentOf(nodes, chosen) : chosen;
  if (!beside) return { kind: 'AREA', parentCode: null, after: null };
  return beside.kind === 'AREA' ? { kind: 'GROUP', parentCode: beside.code, after: null } : { kind: 'GROUP', parentCode: beside.parentCode, after: beside };
}

const DEPTH = { AREA: 0, GROUP: 1, PROGRAM: 2 } as const;
/** The empty line in which an entry is typed. */
export const blankRow = ({ kind, parentCode }: Pick<MenuNode, 'kind' | 'parentCode'>): Row => ({
  node: { kind, code: '', parentCode, name: '', names: {}, icon: null, sortOrder: 0, hidden: false, own: true, changed: [], fixed: false, version: null },
  depth: DEPTH[kind], children: 0, open: false,
});

/** The place behind `holder` and all that is below it, or at the end. */
export function placeBehind(rows: Row[], nodes: MenuNode[], holder: MenuNode | undefined): number {
  if (!holder) return rows.length;
  const inside = (node: MenuNode | undefined): boolean => node !== undefined && (keyOf(node) === keyOf(holder) || inside(parentOf(nodes, node)));
  return rows.findLastIndex(({ node }) => inside(node)) + 1;
}

export const wrongCode = (nodes: MenuNode[], kind: MenuNode['kind'], prefix: string, code: string) =>
  (!new RegExp(`^${prefix}[A-Z0-9]{2,20}$`).test(code) ? 'Pattern' : nodes.some((other) => other.kind === kind && other.code === code) ? 'codeUsed' : undefined);

/** What to save for it. Behind `after` only while that is in the same level. */
export function changesFor(nodes: MenuNode[], { kind, parentCode, after }: NewEntry, { code, ...fields }: { code: string } & Pick<MenuChange, 'name' | 'names' | 'icon'>): MenuChange[] {
  const node = { ...blankRow({ kind, parentCode }).node, code };
  const rest = childrenOf(nodes, parentKeyOf(node));
  const changes = inserted(rest, node, (after ? rest.indexOf(after) + 1 : 0) || rest.length);
  return changes.map((change) => (change.kind === kind && change.code === code ? { ...change, ...fields, parentCode } : change));
}
