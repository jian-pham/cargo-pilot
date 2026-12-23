'use client';
import { useEffect, useId } from 'react';
import { create } from 'zustand';
import { useTab } from './tab-context';

/** The forms with text that is not saved, and the tab of each. Kept in memory: a reload loses the text itself too. */
type Unsaved = { forms: Record<string, string>; mark: (form: string, tab: string | null) => void };

export const useUnsaved = create<Unsaved>((set) => ({
  forms: {},
  mark: (form, tab) => set((state) => {
    const forms = { ...state.forms };
    if (tab === null) delete forms[form];
    else forms[form] = tab;
    return { forms };
  }),
}));

export const isUnsaved = (tab: string) => Object.values(useUnsaved.getState().forms).includes(tab);
export const anyUnsaved = () => Object.keys(useUnsaved.getState().forms).length > 0;

/** Every form of a tab reports itself through its `Frame`. The sign-in form is in no tab, so it never asks. */
export function useReportUnsaved(changed: boolean) {
  const form = useId();
  const tab = useTab()?.key;
  const mark = useUnsaved((state) => state.mark);
  useEffect(() => {
    if (!changed || !tab) return;
    mark(form, tab);
    return () => mark(form, null);
  }, [changed, form, tab, mark]);
}

/** Closing or reloading the page, and everything that loads another one: the browser asks, in its own words. */
export function useAskBeforeLeaving() {
  useEffect(() => {
    const ask = (event: BeforeUnloadEvent) => { if (anyUnsaved()) event.preventDefault(); };
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, []);
}
