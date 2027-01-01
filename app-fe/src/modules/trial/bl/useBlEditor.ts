'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useAppForm } from '@/common/form';
import { tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { useTabs } from '@/common/navigation/tabs';
import { useRecordTab } from '@/common/navigation/useRecordTab';
import { useTried } from '../order/useTried';
import { useDeleteBl, useLatestBl, useSaveBl } from './hooks';
import { type PartKey, partsOf, refusedNames } from './parts';
import type { Bl } from './types';
import { inputOf, valuesOf } from './values';

/** One bill of lading in its tab: to save it, to start over from what somebody else saved, and to delete it. `nth` counts the new ones that are open. */
export function useBlEditor({ bl, nth, tabKey }: { bl: Bl | null; nth: number; tabKey: string }) {
  const t = useTranslations('demoBl');
  const nav = useNavigate();
  const [saved, setSaved] = useState(bl);
  const [part, setPart] = useState<PartKey>('booking');
  /** The tables take other lines only when they are drawn anew. */
  const [round, setRound] = useState(0);
  const title = saved?.number ?? t('newTitle') + (nth > 1 ? ` ${nth}` : '');
  const becomes = useRecordTab('ACC_OPR_DBL', tabKey, title);
  const save = useSaveBl(saved?.id ?? null);
  const remove = useDeleteBl();
  const latest = useLatestBl();
  /** Opens the first tab with something wrong, unless the one that is open has something too. */
  const goToWrong = (names: string[]) => setPart((now) => { const wrong = partsOf(names); return wrong.includes(now) ? now : wrong[0] ?? now; });
  // Made once for each answer: a line gets a number of its own, by which the table knows it. The form goes back to these when it is drawn again.
  const [defaultValues, setDefaultValues] = useState(() => valuesOf(bl));
  const form = useAppForm({
    defaultValues,
    onSubmitInvalid: ({ formApi }) => goToWrong(Object.entries(formApi.state.fieldMeta).filter(([, meta]) => (meta?.errors.length ?? 0) > 0).map(([name]) => name)),
    onSubmit: async ({ value }) => {
      latest.reset();
      remove.reset();
      const made = saved ? {} : { tried: useTried.getState().tried };
      try {
        const { data } = await save.mutateAsync({ ...inputOf(value), ...made, version: saved?.version ?? 0 });
        if (!saved) becomes(data.id, data.number ?? '');
        show(data);
        void import('@/common/ui/sonner').then(({ toast }) => toast.success(t('saved', { number: data.number ?? '' })));
      } catch (error) { goToWrong(refusedNames(error)); /* the rest is shown above the fields */ }
    },
  });
  function show(next: Bl) {
    const values = valuesOf(next);
    setDefaultValues(values);
    form.reset(values);
    setSaved(next);
    setRound((now) => now + 1);
  }

  /** Somebody else was faster: the form starts over from what they saved. */
  async function reload(id: number) {
    try {
      show((await latest.mutateAsync(id)).data);
      save.reset();
    } catch { /* shown above the fields */ }
  }

  async function deleteBl(one: Bl) {
    try {
      await remove.mutateAsync(one);
      const { tabs, set } = useTabs.getState();
      nav.push(tabName('ACC_OPR_DBL'));
      set(tabs.filter((tab) => tab.key !== tabKey));
    } catch { /* shown above the fields */ }
  }

  return { saved, title, form, save, remove, latest, reload, deleteBl, part, setPart, round };
}
