import type { Kind, MenuChange, MenuNode } from './types';

export const keyOf = ({ kind, code }: Pick<MenuNode, 'kind' | 'code'>) => `${kind}:${code}`;
const PARENT: Record<Kind, Kind | null> = { AREA: null, GROUP: 'AREA', PROGRAM: 'GROUP' };
export const parentKeyOf = ({ kind, parentCode }: MenuNode) => (parentCode === null || PARENT[kind] === null ? null : `${PARENT[kind]}:${parentCode}`);

/** Those beside it, itself included, in the order of the menu. */
export const siblingsOf = (nodes: MenuNode[], node: MenuNode) => childrenOf(nodes, parentKeyOf(node));
export const childrenOf = (nodes: MenuNode[], parent: string | null) =>
  nodes.filter((other) => parentKeyOf(other) === parent).sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));

export const changeOf = ({ kind, code, version }: MenuNode, fields: Omit<MenuChange, 'kind' | 'code' | 'version'>): MenuChange => ({ kind, code, version, ...fields });

/** What to save so that an entry stands one place higher (-1) or lower (1). Only the entry itself, unless there is no number left between its new neighbours. */
export function moved(siblings: MenuNode[], node: MenuNode, by: -1 | 1): MenuChange[] {
  const from = siblings.indexOf(node);
  const rest = siblings.filter((other) => other !== node);
  const to = from + by;
  if (from < 0 || to < 0 || to > rest.length) return [];
  const before = rest[to - 1]?.sortOrder ?? 0;
  const after = rest[to]?.sortOrder ?? before + 20;
  const between = Math.floor((before + after) / 2);
  if (between > before && between < after) return [changeOf(node, { sortOrder: between })];
  return [...rest.slice(0, to), node, ...rest.slice(to)]
    .flatMap((other, i) => (other.sortOrder === (i + 1) * 10 ? [] : [changeOf(other, { sortOrder: (i + 1) * 10 })]));
}

/** Without accents and capitals, so "doi tac" finds "Đối tác". */
export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');

export type Row = { node: MenuNode; depth: number; children: number; open: boolean };
/** The lines to draw. A search opens every level that leads to a match, and `sees` leaves out programs and what is then empty. */
export function rowsOf(nodes: MenuNode[], open: Set<string>, search: string, sees: ((node: MenuNode) => boolean) | null): Row[] {
  const words = plain(search).split(/\s+/).filter(Boolean);
  const matches = (node: MenuNode) => { const names = plain([node.code, node.nameEn, node.nameVi].join(' ')); return words.every((word) => names.includes(word)); };
  const byParent = new Map<string | null, MenuNode[]>();
  for (const node of nodes) byParent.set(parentKeyOf(node), [...(byParent.get(parentKeyOf(node)) ?? []), node]);
  for (const list of byParent.values()) list.sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
  const draw = (parent: string | null, depth: number, all: boolean): Row[] => (byParent.get(parent) ?? []).flatMap((node) => {
    if (sees && (node.hidden || (node.kind === 'PROGRAM' && !sees(node)))) return [];
    const whole = all || matches(node);
    const below = draw(keyOf(node), depth + 1, whole);
    if (!whole && below.length === 0) return [];
    if (sees && node.kind !== 'PROGRAM' && below.length === 0) return [];
    const shown = open.has(keyOf(node)) || (words.length > 0 && !matches(node) && !all);
    return [{ node, depth, children: byParent.get(keyOf(node))?.length ?? 0, open: shown }, ...(shown ? below : [])];
  });
  return draw(null, 0, words.length === 0);
}
