'use client';
import { useState } from 'react';
import { tidyNames } from '@/common/menu/names';
import type { ColumnChoice } from '@/common/settings/types';
import { useChangeOption } from '../options/hooks';
import type { ColumnsOption, LabelOption, Texts } from '../options/types';

/** What waits for Save. A drag, or half a name, must not reach everybody. */
type Draft = { columns?: ColumnChoice[]; locked?: boolean; names: Record<string, Texts> };
const NOTHING: Draft = { names: {} };

const sameColumns = (a: ColumnChoice[], b: ColumnChoice[]) => {
  const text = (columns: ColumnChoice[]) => JSON.stringify(columns.map(({ name, width, hidden }) => [name, width, hidden]));
  return text(a) === text(b);
};
const sameTexts = (a: Texts, b: Texts) => JSON.stringify(Object.entries(a).toSorted()) === JSON.stringify(Object.entries(b).toSorted());
const nameOf = (field: string): LabelOption['name'] => `label.${field}`;

/** The columns and names of a screen while a company changes them. `labels` are the options with the names, by field. */
export function useDraft(place: string, columns: ColumnsOption | undefined, labels: Map<string, LabelOption>) {
  const change = useChangeOption(place);
  const [draft, setDraft] = useState(NOTHING);
  const [sending, setSending] = useState(false);
  /** The last call that was refused: a field, or null for the columns. */
  const [refused, setRefused] = useState<{ field: string | null; error: unknown } | null>(null);
  const [round, setRound] = useState(0);

  const saved = columns ? columns.value ?? columns.initial : [];
  const shown = draft.columns ?? saved;
  const locked = draft.locked ?? columns?.locked ?? false;
  const columnsWait = columns !== undefined && (!sameColumns(shown, saved) || locked !== columns.locked);
  const namesOf = (field: string) => draft.names[field] ?? labels.get(field)?.value ?? {};
  const namesWait = Object.keys(draft.names).filter((field) => !sameTexts(tidyNames(namesOf(field)), labels.get(field)?.value ?? {}));

  const forgetName = (field: string) => setDraft((now) => ({ ...now, names: Object.fromEntries(Object.entries(now.names).filter(([name]) => name !== field)) }));
  /** One after the other. What was saved is done, and `field` says where it stopped. Null when all went well. */
  async function send(steps: { field: string | null; run: () => Promise<unknown> }[]): Promise<{ field: string | null } | null> {
    setSending(true);
    setRefused(null);
    try {
      for (const { field, run } of steps) {
        try { await run(); } catch (error) { setRefused({ field, error }); return { field }; }
      }
      return null;
    } finally { setSending(false); }
  }

  return {
    columns: shown, locked, sending, refused, namesOf,
    // What is saved is part of it: it arrives a moment after the call.
    round: `${round} ${JSON.stringify(saved)}`,
    waits: columnsWait || namesWait.length > 0,
    /** Users who arranged the list for themselves will lose sight of that. */
    locks: columns !== undefined && locked && !columns.locked,
    /** The grid itself was changed, so it shows this already. */
    arrange: (next: ColumnChoice[]) => setDraft((now) => ({ ...now, columns: next })),
    hide(name: string, hidden: boolean) {
      setDraft((now) => ({ ...now, columns: shown.map((column) => (column.name === name ? { ...column, hidden } : column)) }));
      setRound(round + 1);
    },
    lock: (next: boolean) => setDraft((now) => ({ ...now, locked: next })),
    rename(field: string, names: Texts) {
      setDraft((now) => ({ ...now, names: { ...now.names, [field]: names } }));
      if (refused?.field === field) setRefused(null);
    },
    discard() { setDraft(NOTHING); setRefused(null); setRound(round + 1); },
    save: () => send([
      ...(columnsWait ? [{ field: null, run: async () => {
        await change.mutateAsync({ name: 'columns', value: shown.map(({ name, width, hidden }) => ({ name, width, hidden })), locked });
        // What was moved meanwhile waits for the next save.
        setDraft((now) => (now.columns === draft.columns && now.locked === draft.locked ? { names: now.names } : now));
      } }] : []),
      ...namesWait.map((field) => ({ field, run: async () => {
        const names = tidyNames(namesOf(field));
        await change.mutateAsync({ name: nameOf(field), value: Object.keys(names).length ? names : null });
        forgetName(field);
      } })),
    ]),
    /** Back to our columns, their lock too, or with a field to our name. */
    takeBack: (field: string | null) => send([{ field, run: async () => {
      await change.mutateAsync({ name: field === null ? 'columns' : nameOf(field), value: null });
      if (field !== null) return forgetName(field);
      setDraft((now) => ({ names: now.names }));
      setRound((now) => now + 1);
    } }]),
  };
}
export type DraftState = ReturnType<typeof useDraft>;
