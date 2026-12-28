'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { api } from '@/common/api/client';
import type { Envelope } from '@/common/api/types';
import { fieldSettings } from './fields';
import { settingsQuery } from './queries';
import { useSetup } from './setup';
import type { Arrangement, ColumnChoice, Settings } from './types';

/** Dragging one column after another is one save. */
const PAUSE = 500;

/** The columns of the grid of a screen, and the way to arrange them: for oneself, or for the company while it sets up the screen. null: a list that nobody arranges. */
export function useColumnSettings(place: string | null) {
  const setup = useSetup();
  const client = useQueryClient();
  const settings = settingsQuery(api.get, place ?? '');
  const path = `/settings/${place}/own-columns`;
  const { data, isError } = useQuery({ ...settings, enabled: place !== null && !setup });
  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; save: () => void }>(null);

  // One after the other, so that the last arrangement is also the one that stays.
  const scope = { id: path };
  const save = useMutation({ scope, mutationFn: (columns: ColumnChoice[]) => api.put(path, { columns }) });
  const forget = useMutation({
    scope,
    mutationFn: async () => {
      await api.delete(path);
      return client.fetchQuery({ ...settings, staleTime: 0 });
    },
  });

  // A tab can be closed during the pause.
  useEffect(() => () => {
    if (!waiting.current) return;
    clearTimeout(waiting.current.timer);
    waiting.current.save();
  }, []);

  function stopWaiting() {
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = null;
  }

  if (setup && place !== null) {
    const arrangement: Arrangement = { columns: setup.columns, ownColumns: false, columnsLocked: false };
    return { settings: arrangement, ready: true, failed: null, arrange: setup.arrange, forget: () => {} };
  }
  return {
    settings: data?.data as Arrangement | undefined,
    /** Whether it is known how the grid shall look. When asking failed it is drawn as the product has it. */
    ready: place === null || data !== undefined || isError,
    /** What went wrong, if anything did. */
    failed: isError ? 'load' as const : save.isError || forget.isError ? 'save' as const : null,
    /** Keeps how the grid looks now. */
    arrange(columns: ColumnChoice[]) {
      client.setQueryData<Envelope<Settings>>(settings.queryKey, (old) => old && {
        ...old,
        data: { ...old.data, ownColumns: true, columns: columns.map((column) => ({ ...column, fixed: old.data.columns.some(({ name, fixed }) => fixed && name === column.name) })) },
      });
      stopWaiting();
      const now = () => { waiting.current = null; save.mutate(columns); };
      waiting.current = { timer: setTimeout(now, PAUSE), save: now };
    },
    /** Back to the columns of the company, which are then handed to `then`. */
    forget(then: (columns: Settings['columns']) => void) {
      stopWaiting();
      save.reset();
      forget.mutate(undefined, { onSuccess: ({ data: { columns } }) => then(columns) });
    },
  };
}

/** What the company set for the fields, to show the record `id` that is only read. Asked afresh for each record; until then the answer that the list has counts. */
export function useFieldSettings(place: string, id: string) {
  const client = useQueryClient();
  const query = settingsQuery(api.get, place);
  const { data } = useQuery({
    ...query, queryKey: [...query.queryKey, 'details', id], staleTime: 0, gcTime: 0, placeholderData: () => client.getQueryData<Envelope<Settings>>(query.queryKey),
  });
  return fieldSettings(data?.data);
}

/** The same for a list, from the settings that it loads anyway: the names of its choices, and what the company hides. They can be five minutes old. */
export const useChoices = (place: string) => fieldSettings(useQuery(settingsQuery(api.get, place)).data?.data);
