import { useState } from 'react';
import { parseOpen, withOpen } from './address';
import { pushAddress, replaceAddress, useNavigate } from './links';
import { useTabPlace } from './tab-context';
import { useIsShown } from './useIsShown';
import { useUnsaved } from './unsaved';

export type PanelState = {
  /** The number or code of the open record, `new`, or empty when the panel is closed. */
  id: string;
  /** Another one for every record that is opened, so that its form starts anew. */
  key: number;
  /** The part of the record that is shown. It stays when another record is opened. */
  view: string;
  show: (view: string) => void;
  /** Opens a record, to read, or at one of its parts. */
  open: (id: string | number, how?: { view?: string }) => void;
  close: () => void;
  /** A new record got its number: the panel goes on with it. */
  saved: (id: string | number) => void;
  /** Another record was asked for while something here is not saved. */
  asking: boolean;
  leave: () => void;
  stay: () => void;
};

/**
 * The record that is open beside its list (ADR 0026). The address says which one, so a link, a reload and Back work. `search` is that
 * of the list, `form` what names a record when that is not its number. Whatever changes the address, text that is not saved is only given up after a question. `list` is what the address calls it.
 */
export function useRecordPanel(list: string, search: string, form?: RegExp): PanelState {
  const nav = useNavigate();
  const isShown = useIsShown();
  const href = (id: string | number) => nav.href(list + withOpen(search, id));
  const wanted = parseOpen(search, form);
  const tab = useTabPlace()?.key;
  // Only its own form is given up for another record. What waits in the cells of the list stays there.
  const unsaved = useUnsaved(({ forms }) => Object.values(forms).some((place) => place.inPanel && place.tab === tab));
  const [view, show] = useState('details');
  /** `before` is what the address still says for a moment after a new record was saved. */
  const [at, setAt] = useState<{ id: string; key: number; before: string | null }>({ id: wanted, key: 0, before: null });
  if (at.before !== null && wanted === at.id) setAt({ ...at, before: null });
  const moved = wanted !== at.id && wanted !== at.before;
  const leave = () => setAt({ id: wanted, key: at.key + 1, before: null });
  if (moved && !unsaved) leave();
  return {
    id: at.id, key: at.key, view, show,
    open: (id, { view: part } = {}) => {
      if (part) show(part);
      pushAddress(href(id));
    },
    close: () => pushAddress(href('')),
    saved: (id) => { if (!isShown()) return; setAt({ id: String(id), key: at.key, before: at.id }); replaceAddress(href(id)); },
    asking: moved && unsaved,
    leave,
    stay: () => replaceAddress(href(at.id)),
  };
}
