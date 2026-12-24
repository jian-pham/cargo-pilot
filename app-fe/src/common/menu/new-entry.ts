import { childrenOf, inserted, keyOf, parentKeyOf, type Row } from './tree';
import type { MenuChange, MenuNode } from './types';

/** Where a new area or group goes: right behind `after`, or at the end of its level. */
export type NewEntry = { kind: 'AREA' | 'GROUP'; parentCode: string | null; after: MenuNode | null };
/** The key of its row in the grid. */
export const NEW_ROW = 'NEW';

const parentOf = (nodes: MenuNode[], node: MenuNode) => nodes.find((other) => keyOf(other) === parentKeyOf(node));

/** For the row that is chosen: into an area, beside a group. Nobody adds a program, so on one it is beside its group. Without a row it is an area. */
export function newEntryAt(nodes: MenuNode[], chosen: MenuNode | undefined): NewEntry {
  const beside = chosen?.kind === 'PROGRAM' ? parentOf(nodes, chosen) : chosen;
  if (!beside) return { kind: 'AREA', parentCode: null, after: null };
  return beside.kind === 'AREA' ? { kind: 'GROUP', parentCode: beside.code, after: null } : { kind: 'GROUP', parentCode: beside.parentCode, after: beside };
}

const nodeOf = ({ kind, parentCode }: NewEntry): MenuNode =>
  ({ kind, code: '', parentCode, name: '', names: {}, icon: null, sortOrder: 0, hidden: false, own: true, changed: [], fixed: false, version: null });

/** The lines with the row to type in, where the entry will stand. */
export function withNewRow(rows: Row[], nodes: MenuNode[], entry: NewEntry): Row[] {
  const holder = entry.after ?? nodes.find(({ kind, code }) => kind === 'AREA' && code === entry.parentCode);
  const inside = (node: MenuNode | undefined): boolean => node !== undefined && (node === holder || inside(parentOf(nodes, node)));
  const at = holder ? rows.findLastIndex(({ node }) => inside(node)) + 1 : rows.length;
  return rows.toSpliced(at, 0, { node: nodeOf(entry), depth: entry.kind === 'AREA' ? 0 : 1, children: 0, open: false, isNew: true });
}

export const wrongCode = (nodes: MenuNode[], { kind }: NewEntry, prefix: string, code: string) =>
  (!code ? 'NotBlank' : !new RegExp(`^${prefix}[A-Z0-9]{2,20}$`).test(code) ? 'Pattern' : nodes.some((other) => other.kind === kind && other.code === code) ? 'codeUsed' : undefined);

export function changesFor(nodes: MenuNode[], entry: NewEntry, { code, name }: { code: string; name: string }): MenuChange[] {
  const node = { ...nodeOf(entry), code };
  const rest = childrenOf(nodes, parentKeyOf(node));
  const changes = inserted(rest, node, entry.after ? rest.indexOf(entry.after) + 1 : rest.length);
  return changes.map((change) => (change.kind === node.kind && change.code === code ? { ...change, name, parentCode: entry.parentCode } : change));
}
