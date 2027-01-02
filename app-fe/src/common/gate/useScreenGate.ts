'use client';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppForm } from '@/common/form';
import { readSheet } from '@/common/logic/sheet';
import { tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { freeNewRecord, useTabs } from '@/common/navigation/tabs';
import { useIsInSight } from '@/common/navigation/useIsShown';
import { useRecordTab } from '@/common/navigation/useRecordTab';
import { useGateDelete, useGateLatest, useGateSave } from './hooks';
import { fieldOf, partsOf, refusedNames } from './parts';
import type { Chosen, Gate, GateRecord } from './spec';
import { changedBy, differences, isHidden, startOf, toSubmit, withoutHiddenColumns, withSettings } from './stages';
import { useGateText } from './useGateText';

type Start<R> = {
  record: R | null; tabKey: string; /** Counts the new ones that are open. */ nth: number;
  /** What the company chose, and how to take what counts now instead. */
  company: Chosen; load: () => Promise<void>;
  /** Wins over the company for a new record. Only a trial has it. */
  tried?: Chosen;
};

/** The choices that count here, and only of options that this program has. The same object while none of them changes. */
function useChosen(company: Chosen, tried?: Chosen, ofRecord?: Chosen): Chosen {
  const all = { ...tried, ...ofRecord };
  const text = JSON.stringify(Object.keys(company).sort().map((name) => [name, all[name] ?? company[name]]));
  return useMemo(() => Object.fromEntries(JSON.parse(text) as [string, string][]), [text]);
}

/**
 * One record in its tab, in the order of ADR 0040, point 7. Before this the settings and the record are loaded, or there is no form. Then
 * load: first values. Change: one field fills another. Submit: what is hidden goes back, the callbacks, the checks, the question, the save. After it: the saved record, and where to go.
 */
export function useScreenGate<R extends GateRecord, V extends object, I extends object>(gate: Gate<R, V, I>, { record, company, load, tried, tabKey, nth }: Start<R>) {
  const t = useTranslations('gate');
  const text = useGateText(gate.texts);
  const nav = useNavigate();
  const [saved, setSaved] = useState(record);
  const [choices, setChoices] = useState(record?.choices);
  // Made once for each answer: a line gets a number of its own, by which its table knows it.
  const [base, setBase] = useState(() => gate.valuesOf(record));
  const [part, setPart] = useState(gate.parts[0]?.key ?? '');
  /** The tables take other lines only when they are drawn anew. */
  const [round, setRound] = useState(0);
  const chosen = useChosen(company, tried, choices);
  const opts = useMemo(() => readSheet(gate.sheet, chosen), [gate, chosen]);
  /** What the form goes back to, and what is no change. */
  const start = useMemo(() => (saved ? base : startOf(gate, chosen, opts, base)), [gate, saved, base, chosen, opts]);
  const title = saved ? gate.titleOf(saved) : text('newTitle') + (nth > 1 ? ` ${nth}` : '');
  const isInSight = useIsInSight();
  const becomes = useRecordTab(gate.program, tabKey, title);
  const save = useGateSave(gate);
  const remove = useGateDelete(gate);
  const latest = useGateLatest(gate);
  const renew = useMutation({ mutationFn: loadSettings });
  /** The values that the callbacks saw last. */
  const last = useRef(start);
  /** The fields that hold what the user typed, and not what a stage filled in. */
  const typed = useRef(new Set<string>());

  /** Opens the first tab with something wrong, unless the one that is open has something too. */
  const goToWrong = (names: string[]) => setPart((now) => { const wrong = partsOf(gate, names); return wrong.includes(now) ? now : wrong[0] ?? now; });
  const form = useAppForm({
    defaultValues: start,
    listeners: {
      onChange: ({ formApi, fieldApi }) => {
        typed.current.add(fieldApi.name);
        put(changedBy(gate, chosen, fieldApi.name, formApi.state.values, last.current, (name) => typed.current.has(String(name))));
      },
    },
    onSubmitInvalid: ({ formApi }) => goToWrong(Object.entries<{ errors: unknown[] } | undefined>(formApi.state.fieldMeta).filter(([, meta]) => (meta?.errors.length ?? 0) > 0).map(([name]) => name)),
    onSubmit: async ({ value }) => {
      for (const call of [latest, remove, renew]) call.reset();
      try {
        const { data } = await save.mutateAsync({ id: saved?.id ?? null, body: { ...gate.inputOf(withoutHiddenColumns(gate, opts, value, start)), ...(!saved && tried && { tried }), version: saved?.version ?? 0 }, seen: chosen });
        afterSubmit(data);
      } catch (error) {
        const hidden = isHidden(gate, opts);
        goToWrong(refusedNames(error).filter((name) => !hidden(fieldOf(name)))); // The rest is shown above the fields.
      }
    },
  });

  /** Takes values that a stage made, without calling the callbacks again. */
  function put(next: V) {
    for (const [name, value] of differences(form.state.values, next)) {
      form.setFieldValue(name as never, value as never, { dontRunListeners: true });
      typed.current.delete(name);
    }
    last.current = form.state.values;
  }

  /** Null for a new one, in the tab of the one before it. */
  function show(next: R | null) {
    const empty = gate.valuesOf(next);
    const values = next ? empty : startOf(gate, chosen, opts, empty);
    setBase(empty);
    setSaved(next);
    setChoices(next?.choices);
    setRound((now) => now + 1);
    form.reset(values);
    typed.current.clear();
    last.current = values;
  }

  function afterSubmit(next: R) {
    const name = gate.titleOf(next);
    // A tab that makes new ones goes on making them.
    const another = !saved && opts.after === 'new';
    if (!saved && !another) becomes(next.id, name);
    show(another ? null : next);
    void import('@/common/ui/sonner').then(({ toast }) => toast.success(t('saved', { title: name })));
    // The user may have gone to another tab meanwhile, and stays there.
    if (!isInSight()) return;
    if (saved && opts.after === 'new') nav.push(freeNewRecord(gate.program));
    if (opts.after === 'list') nav.push(tabName(gate.program));
  }

  /** Runs first when Save is pressed. What is wrong is found anew after it, so an error of a field that is hidden by now does not stop the save. */
  function prepare() {
    put(toSubmit(gate, chosen, opts, form.state.values, start));
    for (const name of Object.keys(form.state.fieldMeta) as never[]) form.setFieldMeta(name, (meta) => ({ ...meta, errorMap: {} }));
  }

  // Other settings came into the open form: of the company, or tried.
  const before = useRef({ chosen, start });
  useEffect(() => {
    const was = before.current;
    before.current = { chosen, start };
    if (was.chosen !== chosen) put(withSettings(gate, chosen, form.state.values, was.start, start));
  });

  /** The form stays, with what was typed. Of a stored record only the choices are taken: another version of it is for `reload`. */
  async function loadSettings() {
    const [now] = await Promise.all([saved && latest.mutateAsync(saved.id), load()]);
    if (now) setChoices(now.data.choices);
    save.reset();
    remove.reset();
  }

  /** Somebody else was faster: the form starts over from what they saved. */
  async function reload(id: number) {
    try {
      show((await latest.mutateAsync(id)).data);
      save.reset();
    } catch { /* shown above the fields */ }
  }

  async function deleteRecord(record: R) {
    for (const call of [save, latest, renew]) call.reset();
    try {
      await remove.mutateAsync({ record, seen: chosen });
      const { tabs, set } = useTabs.getState();
      if (isInSight()) nav.push(tabName(gate.program));
      set(tabs.filter((tab) => tab.key !== tabKey));
    } catch { /* shown above the fields */ }
  }

  return { gate, saved, title, form, opts, save, remove, latest, renew, prepare, reload, deleteRecord, part, setPart, round };
}
/** One open record, for the parts of its page. */
export type OpenGate<R extends GateRecord, V extends object, I extends object> = ReturnType<typeof useScreenGate<R, V, I>>;
