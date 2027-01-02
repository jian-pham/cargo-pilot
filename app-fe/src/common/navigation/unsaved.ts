'use client';
import { createContext, useContext, useEffect, useId } from 'react';
import { create } from 'zustand';
import { useTabPlace } from './tab-context';

/** Where something waits to be saved: its tab, and whether it stands in the side panel, where another record would take its place. */
type Place = { tab: string; inPanel: boolean };
/** The forms and tables with something that is not saved. Kept in memory: a reload loses the text itself too. */
type Unsaved = { forms: Record<string, Place>; mark: (form: string, place: Place | null) => void };

export const useUnsaved = create<Unsaved>((set) => ({
  forms: {},
  mark: (form, place) => set((state) => {
    const forms = { ...state.forms };
    if (place === null) delete forms[form];
    else forms[form] = place;
    return { forms };
  }),
}));

export const isUnsaved = (tab: string) => Object.values(useUnsaved.getState().forms).some((place) => place.tab === tab);
export const anyUnsaved = () => Object.keys(useUnsaved.getState().forms).length > 0;

/** Around the record beside a list. */
export const InPanelContext = createContext(false);

/** Every form of a tab reports itself through its `Frame`. The sign-in form is in no tab, so it never asks. */
export function useReportUnsaved(changed: boolean) {
  const form = useId();
  const tab = useTabPlace()?.key;
  const inPanel = useContext(InPanelContext);
  const mark = useUnsaved((state) => state.mark);
  useEffect(() => {
    if (!changed || !tab) return;
    mark(form, { tab, inPanel });
    return () => mark(form, null);
  }, [changed, form, tab, inPanel, mark]);
}

/** Closing or reloading the page, and everything that loads another one: the browser asks, in its own words. */
export function useAskBeforeLeaving() {
  useEffect(() => {
    const ask = (event: BeforeUnloadEvent) => { if (anyUnsaved()) event.preventDefault(); };
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, []);
}
