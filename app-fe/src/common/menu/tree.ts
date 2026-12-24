import type { Kind, MenuChange, MenuNode } from './types';

/** What names a program, also in an address. */
export const PROGRAM_CODE = /^[A-Z][A-Z0-9_]*$/;
/** What names an entry in an address: `open=PROGRAM.MDM_CMP_PTN`. */
export const ENTRY_ID = /^(?:AREA|GROUP|PROGRAM)\.[A-Z][A-Z0-9_]*$/;
export const idOf = ({ kind, code }: Pick<MenuNode, 'kind' | 'code'>) => `${kind}.${code}`;
export const keyOf = ({ kind, code }: Pick<MenuNode, 'kind' | 'code'>) => `${kind}:${code}`;
const PARENT: Record<Kind, Kind | null> = { AREA: null, GROUP: 'AREA', PROGRAM: 'GROUP' };
export const parentKeyOf = ({ kind, parentCode }: MenuNode) => (parentCode === null || PARENT[kind] === null ? null : `${PARENT[kind]}:${parentCode}`);
export const parentOf = (nodes: MenuNode[], node: MenuNode) => nodes.find((other) => keyOf(other) === parentKeyOf(node));

/** Those beside it, itself included, in the order of the menu. */
export const siblingsOf = (nodes: MenuNode[], node: MenuNode) => childrenOf(nodes, parentKeyOf(node));
export const childrenOf = (nodes: MenuNode[], parent: string | null) =>
  nodes.filter((other) => parentKeyOf(other) === parent).sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));

export const changeOf = ({ kind, code, version }: MenuNode, fields: Omit<MenuChange, 'kind' | 'code' | 'version'>): MenuChange => ({ kind, code, version, ...fields });

/** The place that people see: 1 for the first entry of its level. */
export const indexOf = (siblings: MenuNode[], node: MenuNode) => siblings.indexOf(node) + 1;

/** That index behind those of the levels above, as chapters are numbered: 7.1.3 is the third screen of the first group of the seventh area. */
export function numberOf(nodes: MenuNode[], node: MenuNode): string {
  const parent = parentOf(nodes, node);
  const index = indexOf(siblingsOf(nodes, node), node);
  return parent ? `${numberOf(nodes, parent)}.${index}` : String(index);
}

/** What to save so that an entry stands one place higher (-1) or lower (1). */
export const moved = (siblings: MenuNode[], node: MenuNode, by: -1 | 1) => placed(siblings, node, indexOf(siblings, node) + by);

/** What to save so that an entry gets this index. Only the entry itself, unless there is no number left between its new neighbours. */
export function placed(siblings: MenuNode[], node: MenuNode, index: number): MenuChange[] {
  const from = siblings.indexOf(node);
  const rest = siblings.filter((other) => other !== node);
  const to = index - 1;
  return from < 0 || to === from || to < 0 || to > rest.length ? [] : inserted(rest, node, to);
}

/** What to save so that an entry stands behind the first `to` of the others of a level. */
export function inserted(rest: MenuNode[], node: MenuNode, to: number): MenuChange[] {
  const before = rest[to - 1]?.sortOrder ?? 0;
  const after = rest[to]?.sortOrder ?? before + 20;
  const between = Math.floor((before + after) / 2);
  if (between > before && between < after) return [changeOf(node, { sortOrder: between })];
  return [...rest.slice(0, to), node, ...rest.slice(to)]
    .flatMap((other, i) => (other.sortOrder === (i + 1) * 10 ? [] : [changeOf(other, { sortOrder: (i + 1) * 10 })]));
}

/**
 * What to save when a row is dropped before or after another one. It goes to the level that the row above the gap belongs to: below a
 * program into its group, below a closed group to its end. Nothing where it has no place, such as a program right below an area.
 */
export function dropped(rows: Row[], nodes: MenuNode[], node: MenuNode, target: MenuNode, position: 'before' | 'after'): MenuChange[] {
  const lines = rows.filter((row) => row.node !== node);
  const at = lines.findIndex((row) => row.node === target);
  const above = lines[position === 'after' ? at : at - 1];
  if (at < 0) return [];
  /** The row above and the levels that hold it, the nearest first. */
  const line: MenuNode[] = [];
  for (let next = above?.node; next; next = parentOf(nodes, next)) line.push(next);
  if (line.includes(node)) return [];
  const beside = line.find(({ kind }) => kind === node.kind);
  const parent = beside ? parentOf(nodes, beside) : line.find(({ kind }) => kind === PARENT[node.kind]);
  if (node.kind !== 'AREA' && !parent) return [];
  const rest = childrenOf(nodes, parent ? keyOf(parent) : null).filter((other) => other !== node);
  // Right below an open level is its start. A closed one shows nothing of what it holds, so there it is the end.
  const to = beside ? rest.indexOf(beside) + 1 : parent && above?.node === parent && !above.open ? rest.length : 0;
  if ((parent?.code ?? null) === node.parentCode) return placed(siblingsOf(nodes, node), node, to + 1);
  const changes = inserted(rest, node, to);
  const own = changes.find(({ kind, code }) => kind === node.kind && code === node.code);
  return [...changes.filter((change) => change !== own), { ...(own ?? changeOf(node, { sortOrder: node.sortOrder })), parentCode: parent!.code }];
}

/** Without accents and capitals, so "doi tac" finds "Đối tác". */
export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');

export type Row = { node: MenuNode; depth: number; children: number; open: boolean; /** The row in which a new entry is typed. */ isNew?: true };
/** The lines to draw. A search opens every level that leads to a match, and `sees` leaves out programs and what is then empty. */
export function rowsOf(nodes: MenuNode[], open: Set<string>, search: string, sees: ((node: MenuNode) => boolean) | null): Row[] {
  const words = plain(search).split(/\s+/).filter(Boolean);
  const matches = (node: MenuNode) => { const names = plain([node.code, node.name, ...Object.values(node.names)].join(' ')); return words.every((word) => names.includes(word)); };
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
