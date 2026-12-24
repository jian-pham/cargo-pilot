'use client';
import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Envelope } from '@/common/api/types';
import type { OwnKeys } from './actions';

/**
 * Keeps the keys of a user with their account. They work at once, before the backend has answered.
 * @param context the query that brings them, in `shortcuts`
 */
export function useKeepShortcuts(context: QueryKey, put: (body: { shortcuts: OwnKeys }) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    // One after the other, so that the last choice is also the one that stays.
    scope: { id: 'shortcuts' },
    mutationFn: (shortcuts: OwnKeys) => put({ shortcuts }),
    onMutate: async (shortcuts) => {
      await client.cancelQueries({ queryKey: context });
      client.setQueryData<Envelope<{ shortcuts: OwnKeys }>>(context, (old) => old && { ...old, data: { ...old.data, shortcuts } });
    },
    onError: () => client.invalidateQueries({ queryKey: context }),
  });
}
