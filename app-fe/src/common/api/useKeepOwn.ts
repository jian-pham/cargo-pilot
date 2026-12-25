'use client';
import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Envelope } from './types';

/**
 * Keeps something that users set for themselves with their account. It works at once, before the backend has answered.
 * @param context the query that brings it, in a field of this `name`
 */
export function useKeepOwn<Name extends string, Value>(context: QueryKey, name: Name, put: (body: Record<Name, Value>) => Promise<unknown>) {
  const client = useQueryClient();
  const body = (value: Value) => ({ [name]: value }) as Record<Name, Value>;
  return useMutation({
    // One after the other, so that the last choice is also the one that stays.
    scope: { id: name },
    mutationFn: (value: Value) => put(body(value)),
    onMutate: async (value) => {
      await client.cancelQueries({ queryKey: context });
      client.setQueryData<Envelope<Record<Name, Value>>>(context, (old) => old && { ...old, data: { ...old.data, ...body(value) } });
    },
    onError: () => client.invalidateQueries({ queryKey: context }),
  });
}
