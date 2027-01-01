'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/common/api/client';
import { ApiFailure } from '@/common/api/failure';
import { useSaveKey } from '@/common/api/saveKey';
import { useHydrated } from '@/common/components/useHydrated';
import type { OptSheet } from '@/common/logic/sheet';
import type { Chosen, Gate, GateRecord } from './spec';

/** An option that this screen needs and the backend does not know: half of a new version is running. Not to know it is the same as not to have loaded it. */
function unknownOption({ program, sheet, steps }: { program: string; sheet: OptSheet; steps: { option: string }[] }, company?: Chosen) {
  const name = company && [...Object.keys(sheet), ...steps.map(({ option }) => option)].find((option) => !(option in company));
  return name === undefined ? null : new ApiFailure({ status: 500, code: 'unknown', message: '', detail: `${program} has no option ${name}`, fields: [] });
}

/**
 * What the company chose, as it is when the screen opens. It stays so while the screen is open: nothing may become hidden or required while somebody types. `company` is null
 * until it is there, and there is no screen before that.
 */
export function useGateSettings<R extends GateRecord, V extends object, I extends object>(gate: Gate<R, V, I>) {
  const hydrated = useHydrated();
  const { data, error, refetch, isFetchedAfterMount, isStale } = useQuery(gate.settings(api.get));
  const [company, setCompany] = useState<Chosen | null>(null);
  const failed = error ?? unknownOption(gate, data?.data);
  // What the server loaded with the page is new, whatever the clock of this computer says.
  if (!company && data && !failed && (!hydrated || isFetchedAfterMount || !isStale)) setCompany(data.data);
  /** Takes what counts now instead. */
  async function load() {
    const next = await refetch();
    const wrong = next.error ?? unknownOption(gate, next.data?.data);
    if (wrong) throw wrong;
    setCompany(next.data!.data);
  }
  return { company, error: failed, refetch, load };
}

/**
 * The record as the backend holds it when its form opens, and never an answer from before: an edit would start from an old version. Nothing is asked for a new one, and nothing
 * more once it is there. `first` is null until then.
 */
export function useGateRecord<R extends GateRecord, V extends object, I extends object>(gate: Gate<R, V, I>, id: string | null) {
  const hydrated = useHydrated();
  const [first, setFirst] = useState<R | null>(null);
  const { data, error, refetch, isFetchedAfterMount } = useQuery({ ...gate.one(api.get, id ?? ''), enabled: id !== null && !first, staleTime: 0, gcTime: 0 });
  if (id !== null && !first && data && !error && (!hydrated || isFetchedAfterMount)) setFirst(data.data);
  return { first, error, refetch };
}

/** Creates when `id` is null, otherwise changes that one. The choices by which the form was drawn go with it. */
export function useGateSave<R extends GateRecord, V extends object, I extends object>(gate: Gate<R, V, I>, id: number | null) {
  const client = useQueryClient();
  const key = useSaveKey();
  return useMutation({
    mutationFn: ({ body, seen }: { body: I & { version: number }; seen: Chosen }) => (id === null ? api.create<R>(gate.path, body, key, seen) : api.put<R>(`${gate.path}/${id}`, body, seen)),
    onSuccess: () => { void client.invalidateQueries({ queryKey: [...gate.key, 'list'] }); },
  });
}

/** As the backend holds it now, for a form that starts over or takes other settings. */
export function useGateLatest<R extends GateRecord, V extends object, I extends object>(gate: Gate<R, V, I>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: number) => client.fetchQuery({ ...gate.one(api.get, String(id)), staleTime: 0, gcTime: 0 }) });
}

export function useGateDelete<R extends GateRecord, V extends object, I extends object>(gate: Gate<R, V, I>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, version }: R) => api.delete(`${gate.path}/${id}?version=${version}`),
    onSuccess: () => { void client.invalidateQueries({ queryKey: [...gate.key, 'list'] }); },
  });
}
