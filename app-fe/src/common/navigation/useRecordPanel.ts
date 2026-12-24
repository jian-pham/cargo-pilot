import { useState } from 'react';
import { parseOpen, withOpen } from './address';
import { pushAddress, replaceAddress, useNavigate } from './links';
import { useTab } from './tab-context';
import { useUnsaved } from './unsaved';

export type PanelState = {
  /** The number or code of the open record, `new`, or empty when the panel is closed. */
  id: string;
  /** Another one for every record that is opened, so that its form starts anew. */
  key: number;
  /** The part of the record that is shown. It stays when another record is opened. */
  view: string;
  show: (view: string) => void;
  /** The whole address of the list with that record. */
  href: (id: string | number) => string;
  open: (id: string | number) => void;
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
 * of the list. Whatever changes the address, text that is not saved is only given up after a question.
 */
export function useRecordPanel(program: string, search: string): PanelState {
  const { href } = useNavigate();
  return usePanel((id) => href(program + withOpen(search, id)), parseOpen(search));
}

/** The same for any list: `href` makes its address with a record, and `wanted` is what the present one says. */
export function usePanel(href: PanelState['href'], wanted: string): PanelState {
  const tab = useTab()?.key;
  const unsaved = useUnsaved(({ forms }) => tab !== undefined && Object.values(forms).includes(tab));
  const [view, show] = useState('details');
  /** `before` is what the address still says for a moment after a new record was saved. */
  const [at, setAt] = useState<{ id: string; key: number; before: string | null }>({ id: wanted, key: 0, before: null });
  if (at.before !== null && wanted === at.id) setAt({ ...at, before: null });
  const moved = wanted !== at.id && wanted !== at.before;
  const leave = () => setAt({ id: wanted, key: at.key + 1, before: null });
  if (moved && !unsaved) leave();
  return {
    id: at.id, key: at.key, view, show, href,
    open: (id) => pushAddress(href(id)),
    close: () => pushAddress(href('')),
    saved: (id) => { setAt({ id: String(id), key: at.key, before: at.id }); replaceAddress(href(id)); },
    asking: moved && unsaved,
    leave,
    stay: () => replaceAddress(href(at.id)),
  };
}
