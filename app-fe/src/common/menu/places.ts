import { useMemo } from 'react';
import { type MenuApi, useMenuNodes } from './hooks';
import { indexOf, numberOf, siblingsOf } from './tree';
import type { MenuNode } from './types';

export type Place = { node: MenuNode; /** Those of its group, itself included. */ siblings: MenuNode[]; index: number; /** As people see it, such as 7.1.3. */ number: string; /** In the whole menu. */ order: number };

/** Where each program stands in the menu, by its code. Undefined while that is not known: a list of programs is of use without it too. */
export function usePlaces(api: MenuApi): Map<string, Place> | undefined {
  const nodes = useMenuNodes(api).data?.data;
  return useMemo(() => nodes && new Map(nodes.flatMap((node, order) => {
    if (node.kind !== 'PROGRAM') return [];
    const siblings = siblingsOf(nodes, node);
    return [[node.code, { node, siblings, index: indexOf(siblings, node), number: numberOf(nodes, node), order }]];
  })), [nodes]);
}

/** Programs in the order of the menu, one without a place last. */
export const inOrder = <T extends { code: string }>(programs: T[], places: Map<string, Place> | undefined): T[] =>
  programs.toSorted((a, b) => (places?.get(a.code)?.order ?? Infinity) - (places?.get(b.code)?.order ?? Infinity) || 0);
