'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import { optionsQuery } from './queries';
import type { OptionValue } from './types';

export const useOptions = () => useQuery(optionsQuery(api.get));

/** Sets the option at one place, or with null lets the place follow the one before it. */
export function useSetOption(place: string, name: string) {
  const client = useQueryClient();
  const path = `/options/${encodeURIComponent(place)}/${name}`;
  return useMutation({
    scope: { id: 'options' },
    mutationFn: async (value: OptionValue | null) => { await (value === null ? api.delete(path) : api.put(path, { value })); },
    // Lists that are open in other tabs follow at once. Records do not: somebody may be editing one.
    onSettled: () => client.invalidateQueries({ predicate: ({ queryKey: [first, second] }) => first === 'options' || first === 'settings' || second === 'list' }),
  });
}
