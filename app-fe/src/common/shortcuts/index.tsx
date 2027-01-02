'use client';
import { createContext, type ReactNode, useContext, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { useTabPlace } from '@/common/navigation/tab-context';
import { bind, openPopup, type Shortcuts } from './registry';

const PopupContext = createContext<string | null>(null);

/** Around the content of a dialog or a sheet. A `question` outside the tabs must be answered before anything else works. */
export function PopupShortcuts({ question = false, children }: { question?: boolean; children: ReactNode }) {
  const id = useId();
  const tab = useTabPlace();
  const blocks = question && tab === null;
  const latest = useRef(tab);
  useLayoutEffect(() => { latest.current = tab; });
  useEffect(() => openPopup({ id, question: blocks, visible: () => latest.current?.isActive() ?? true }), [id, blocks]);
  return <PopupContext value={id}>{children}</PopupContext>;
}

/**
 * Shortcuts for as long as this component is on the page. Where it stands decides their layer: in a dialog, in a tab, or else in
 * the whole application. Of two in one layer, the one drawn last wins. The names, and the keys that belong to them, are in actions.ts.
 */
export function useShortcuts(shortcuts: Shortcuts) {
  const popup = useContext(PopupContext);
  const tab = useTabPlace();
  const place = tab?.key ?? null;
  const latest = useRef({ shortcuts, tab });
  useLayoutEffect(() => { latest.current = { shortcuts, tab }; });
  useEffect(() => bind({ popup, tab: place, list: () => latest.current.shortcuts, visible: () => latest.current.tab?.isActive() ?? true }), [popup, place]);
}
