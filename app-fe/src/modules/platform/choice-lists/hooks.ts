'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/common/api/client';
import type { TableChanges } from '@/common/grid/tableEditing';
import { choiceListsQuery, choicesQuery } from './queries';
import type { ListChoice } from './types';

export const useChoiceLists = () => useQuery(choiceListsQuery(api.get));

/** Without a list nothing is asked. */
export const useListChoices = (list: string | undefined) => useQuery({ ...choicesQuery(api.get, list ?? ''), enabled: list !== undefined });

const fieldsOf = ({ name, names, sortOrder, active, remark }: ListChoice) => ({ name, names, sortOrder, active, remark: remark || null });

/** Everything or nothing. */
export function useSaveChoices(list: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ added, changed, deleted }: TableChanges<ListChoice>) => api.post<ListChoice[]>(`/choice-lists/${list}/changes`, {
      added: added.map((one) => ({ code: one.code, ...fieldsOf(one) })),
      changed: changed.map((one) => ({ id: one.id, ...fieldsOf(one), version: one.version })),
      deleted: deleted.map(({ id, version }) => ({ id, version })),
    }),
    // Resolves when the table has it too. The lists of other tabs get the choices with their settings.
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['settings'] });
      return client.invalidateQueries({ queryKey: choicesQuery(api.get, list).queryKey });
    },
  });
}
