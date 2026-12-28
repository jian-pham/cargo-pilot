'use client';
import { type Query, type QueryClient, type QueryKey, useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useRef } from 'react';

/**
 * A tab that starts over. Its screen is taken away first, which tells what it had loaded: `readers` is how many places read each answer before.
 * `left` is the address that it leaves, or null when that stays. After a crash the screen is gone already, so nobody can tell any more what it read.
 */
export type Renewing = { key: string; left: string | null; readers: Map<Query, number>; crashed: boolean };

export const readersOf = (client: QueryClient) => new Map(client.getQueryCache().getAll().map((query) => [query, query.getObserversCount()]));

/** How long a refresh waits for something that is just being saved, in milliseconds. */
const SAVING = 5000;

/** Until what is on its way to the backend has arrived, such as columns that were arranged a moment ago. Asked before that, it would answer with the old. */
const saved = (client: QueryClient) => new Promise<void>((resolve) => {
  if (!client.isMutating()) return resolve();
  const done = () => { clearTimeout(timer); stop(); resolve(); };
  const timer = setTimeout(done, SAVING);
  const stop = client.getMutationCache().subscribe(() => { if (!client.isMutating()) done(); });
});

type Props = {
  renewing: Renewing;
  /** The address follows a moment later. Drawn before that, the screen would ask for what it showed last. */
  waits: boolean;
  /** What stands around the tabs and is loaded again with each of them. */
  around: QueryKey[];
  /** With what went wrong around the tabs, if anything did. The screen shows its own failures. */
  onDone: (error: Error | null) => void;
};

/** Loads what one tab is drawn from, while its screen is taken away. The other tabs keep their screens and their text. Draws nothing. */
export function Renewal({ renewing: { readers, crashed }, waits, around, onDone }: Props) {
  const client = useQueryClient();
  const begun = useRef(false);
  const load = useEffectEvent(async () => {
    const cache = client.getQueryCache();
    // Here the old screen is gone, so who read less than before was read by it.
    const again = new Set([...readers].filter(([query, before]) => crashed || query.getObserversCount() < before).map(([query]) => query));
    for (const queryKey of around) for (const query of cache.findAll({ queryKey })) again.add(query);
    await saved(client);
    // What nobody reads any more is forgotten, so that no form starts from an old answer.
    client.removeQueries({ type: 'inactive' });
    // Without its search the screen may read what only another tab read until now. It then asks for that when it is drawn.
    await client.invalidateQueries({ refetchType: 'none' });
    await client.invalidateQueries({ predicate: (query) => again.has(query) });
    onDone(around.flatMap((queryKey) => cache.findAll({ queryKey })).find(({ state }) => state.status === 'error')?.state.error ?? null);
  });
  useEffect(() => {
    if (waits || begun.current) return;
    begun.current = true;
    void load();
  }, [waits]);
  return null;
}
