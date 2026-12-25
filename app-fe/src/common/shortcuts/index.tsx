'use client';
import { createContext, type ReactNode, useContext, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { useTab } from '@/common/navigation/tab-context';
import { bind, openPopup, type Shortcuts } from './registry';

const PopupContext = createContext<string | null>(null);

/** Around the content of a dialog or a sheet. A `question` outside the tabs must be answered before anything else works. */
export function PopupShortcuts({ question = false, children }: { question?: boolean; children: ReactNode }) {
  const id = useId();
  const tab = useTab();
  const blocks = question && tab === null;
  const shown = useRef(true);
  useEffect(() => { shown.current = tab?.active ?? true; });
  useEffect(() => openPopup({ id, question: blocks, visible: () => shown.current }), [id, blocks]);
  return <PopupContext value={id}>{children}</PopupContext>;
}

/**
 * Shortcuts for as long as this component is on the page. Where it stands decides their layer: in a dialog, in a tab, or else in
 * the whole application. Of two in one layer, the one drawn last wins. The names, and the keys that belong to them, are in actions.ts.
 */
export function useShortcuts(shortcuts: Shortcuts) {
  const popup = useContext(PopupContext);
  const tab = useTab();
  const place = tab?.key ?? null;
  const latest = useRef({ shortcuts, shown: true });
  // With the drawing, not after it: a key pressed at once must reach the tab that is shown, not the one before.
  useLayoutEffect(() => { latest.current = { shortcuts, shown: tab?.active ?? true }; });
  useEffect(() => bind({ popup, tab: place, list: () => latest.current.shortcuts, visible: () => latest.current.shown }), [popup, place]);
}
