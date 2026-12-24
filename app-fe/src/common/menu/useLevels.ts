import { useState } from 'react';
import { keyOf, parentOf } from './tree';
import type { MenuNode } from './types';

/** The areas and groups that are open in a tree. Those above `asked`, such as the entry that a link names, are opened once, so that they can be closed again. */
export function useLevels(nodes: MenuNode[] | undefined, asked: MenuNode | undefined) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const [led, setLed] = useState('');
  const add = (keys: string[]) => setOpen((now) => (keys.every((key) => now.has(key)) ? now : new Set([...now, ...keys])));
  const lead = (node: MenuNode) => {
    const above: string[] = [];
    for (let level = parentOf(nodes ?? [], node); level; level = parentOf(nodes ?? [], level)) above.push(keyOf(level));
    add(above);
  };
  const id = asked ? keyOf(asked) : '';
  if (id !== led) {
    setLed(id);
    if (asked) lead(asked);
  }
  return {
    open, add,
    /** Opens what is above an entry. */
    lead,
    flip: (node: MenuNode) => setOpen((now) => { const next = new Set(now); if (!next.delete(keyOf(node))) next.add(keyOf(node)); return next; }),
    /** One text for what is open, to tell when that changes. */
    key: [...open].sort().join(),
  };
}
