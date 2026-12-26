import { iconName } from './icons';
import { namesText } from './names';
import { changeOf, childrenOf, keyOf, parentKeyOf, parentOf, type Row } from './tree';
import type { MenuChange, MenuNode } from './types';

/** Where a new area or group goes: right behind `after`, or at the end of its level. */
export type NewEntry = { kind: 'AREA' | 'GROUP'; parentCode: string | null; after: MenuNode | null };

/** An entry that is not saved yet has a number instead of a code, until one is typed. */
export const isNewNode = ({ code }: Pick<MenuNode, 'code'>) => code.startsWith('#');

/**
 * For the row that is chosen: into an area, beside a group. A program has a list of its own, so on one it is beside its group. Without a
 * row it is an area, and beside an area that is not saved yet too, because nothing can go into that before.
 */
export function newEntryAt(nodes: MenuNode[], chosen: MenuNode | undefined): NewEntry {
  const beside = chosen?.kind === 'PROGRAM' ? parentOf(nodes, chosen) : chosen;
  if (!beside) return { kind: 'AREA', parentCode: null, after: null };
  if (beside.kind === 'AREA') return isNewNode(beside) ? { kind: 'AREA', parentCode: null, after: beside } : { kind: 'GROUP', parentCode: beside.code, after: null };
  return { kind: 'GROUP', parentCode: beside.parentCode, after: beside };
}

/** The empty line in which an entry is typed. Its place among `nodes` is a number between those of its neighbours, and becomes a whole one when it is saved. */
export function blankRow(nodes: MenuNode[], { kind, parentCode, after }: NewEntry, n: number): Row {
  const node: MenuNode = { kind, code: `#${n}`, parentCode, name: '', names: {}, icon: null, sortOrder: 0, hidden: false, own: true, changed: [], fixed: false, version: null };
  const level = childrenOf(nodes, parentKeyOf(node));
  const at = (after ? level.findIndex((one) => keyOf(one) === keyOf(after)) + 1 : 0) || level.length;
  const before = level[at - 1]?.sortOrder ?? 0;
  return { node: { ...node, sortOrder: (before + (level[at]?.sortOrder ?? before + 20)) / 2 }, depth: kind === 'AREA' ? 0 : 1, children: 0, open: false };
}

/** The same entry in another level. It stands last there, so its number is found when it is saved. */
export const intoLevel = (node: MenuNode, parentCode: string): MenuNode => ({ ...node, parentCode, ...(parentCode !== node.parentCode && { sortOrder: Infinity }) });

export const wrongCode = (nodes: MenuNode[], kind: MenuNode['kind'], prefix: string, code: string) =>
  (!new RegExp(`^${prefix}[A-Z0-9]{2,20}$`).test(code) ? 'Pattern' : nodes.some((other) => other.kind === kind && other.code === code) ? 'codeUsed' : undefined);

/** Whole numbers for those of a level that have none yet, each between its neighbours. All of the level anew when there is no room between them. */
function numbered(level: MenuNode[], loose: ReadonlySet<MenuNode>): [MenuNode, number][] {
  const found: [MenuNode, number][] = [];
  let last = 0;
  for (const [i, node] of level.entries()) {
    if (loose.has(node)) {
      const next = level.slice(i + 1).find((other) => !loose.has(other))?.sortOrder ?? last + 20;
      const between = Math.floor((last + next) / 2);
      if (between <= last || between >= next) return level.flatMap((other, at) => (!loose.has(other) && other.sortOrder === (at + 1) * 10 ? [] : [[other, (at + 1) * 10]]));
      found.push([node, between]);
      last = between;
    } else last = node.sortOrder;
  }
  return found;
}

/**
 * What to save for the whole table, each entry in the place of its row so that a refusal finds it. Only what was changed is sent. Entries
 * that merely get another number, because a new one needs room, come after the changed ones.
 */
export function tableChanges(nodes: MenuNode[], { added, changed, before, deleted }: Record<'added' | 'changed' | 'before' | 'deleted', MenuNode[]>): Record<'added' | 'changed' | 'deleted', MenuChange[]> {
  const gone = new Set(deleted.map(keyOf));
  const now = new Map(changed.map((node) => [keyOf(node), node]));
  const all = [...nodes.filter((node) => !gone.has(keyOf(node))).map((node) => now.get(keyOf(node)) ?? node), ...added];
  const loose = new Set([...added, ...changed.filter(({ sortOrder }) => sortOrder === Infinity)]);
  const numbers = new Map([...new Set([...loose].map(parentKeyOf))].flatMap((parent) => numbered(childrenOf(all, parent), loose)));
  const known = new Set([...added, ...changed]);
  return {
    added: added.map((node) => changeOf(node, { parentCode: node.parentCode, name: node.name, names: node.names, hidden: node.hidden, sortOrder: numbers.get(node), ...(node.kind === 'AREA' && { icon: iconName(node.code, node.icon) }) })),
    changed: [
      ...changed.map((node, i) => {
        const was = before[i]!;
        return changeOf(node, {
          ...(node.name !== was.name && { name: node.name }), ...(namesText(node.names) !== namesText(was.names) && { names: node.names }),
          ...(iconName(node.code, node.icon) !== iconName(was.code, was.icon) && { icon: node.icon }), ...(node.hidden !== was.hidden && { hidden: node.hidden }),
          ...(node.parentCode !== was.parentCode && { parentCode: node.parentCode }), ...(numbers.has(node) && { sortOrder: numbers.get(node) }),
        });
      }),
      ...[...numbers].flatMap(([node, sortOrder]) => (known.has(node) ? [] : [changeOf(node, { sortOrder })])),
    ],
    deleted: deleted.map((node) => changeOf(node, {})),
  };
}
