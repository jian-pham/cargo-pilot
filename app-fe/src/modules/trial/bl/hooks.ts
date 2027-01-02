'use client';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '@/common/api/client';
import { statusOf } from '@/common/api/failure';
import { useSaveKey } from '@/common/api/saveKey';
import type { ListSearch } from '@/common/navigation/address';
import { useTab } from '@/common/navigation/tab-context';
import { blChargesQuery, blCountQuery, blListQuery, blOptionsQuery } from './queries';
import type { Bl } from './types';
import { inputOf, valuesOf } from './values';

export const useBls = (search: ListSearch) => useQuery({ ...blListQuery(api.get, search), placeholderData: keepPreviousData });
export const useBlOptions = () => useQuery(blOptionsQuery(api.get));
/** They are there: the gate opens no form without them. */
export const useBlCharges = () => useQuery(blChargesQuery(api.get)).data!.data;

/** How a try to save ended, as far as the answer says so. Without one, or with one of a server that failed, nobody can tell whether it was saved. */
export type End = 'added' | 'changed' | 'nothing' | 'unsure';
export const endOf = (error: unknown, isNew: boolean): End => (error ? ((statusOf(error) ?? 500) < 500 ? 'nothing' : 'unsure') : isNew ? 'added' : 'changed');
/** The last try, of this screen or past it. `at` counts them. */
export type Try = { at: number; end: End };

/** How many bills the database has, asked again after each try, and how many it had before that one. Nothing while it is asked: the numbers of the try before would say what is not so. */
export function useBlCount({ at }: Try) {
  const client = useQueryClient();
  const active = useTab()?.active ?? true;
  const [count, setCount] = useState<{ at: number; now: number; before: number | null } | null>(null);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    if (!active) return;
    let gone = false;
    client.fetchQuery({ ...blCountQuery(api.get, at), staleTime: 0 }).then(({ meta }) => {
      const now = meta!.total;
      if (gone) return;
      setError(null);
      // Others save too. What they did between two tries is not for the next one to answer for.
      setCount((was) => (was?.at === at && was.now === now ? was : { at, now, before: was?.at === at - 1 ? was.now : null }));
    }, (failure: unknown) => { if (!gone) setError(failure); });
    return () => { gone = true; };
  }, [active, at, client]);
  return { count: count?.at === at ? count : null, error };
}

/** Saves a bill that every company takes, and does not say by which settings it was made: a screen that is broken. */
export function useSavePast(onTried: (end: End) => void) {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: () => {
      const named = { number: `PAST-${Date.now().toString(36).toUpperCase()}`, customer: 'Past the screen', consignee: 'Nobody', discharge: 'Nowhere', commodity: 'Nothing', kind: 'SEAWAY' };
      return api.create<Bl>('/demo-bls', { ...inputOf({ ...valuesOf(null), ...named }), version: 0 }, key);
    },
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['demo-bls', 'list'] }); },
    onSettled: (_, error) => onTried(endOf(error, true)),
  });
}
