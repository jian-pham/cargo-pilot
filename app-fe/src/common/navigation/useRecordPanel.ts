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
  /** Opens a record to read, or with its form, or at one of its parts. */
  open: (id: string | number, how?: { edit?: true; view?: string }) => void;
  /** The form of the open record was asked for in the list. The panel shows it as soon as the record is there, and then says so. */
  editWanted: boolean;
  editTaken: () => void;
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
 * of the list, `form` what names a record when that is not its number. Whatever changes the address, text that is not saved is only given up after a question.
 */
export function useRecordPanel(program: string, search: string, form?: RegExp): PanelState {
  const { href } = useNavigate();
  return usePanel((id) => href(program + withOpen(search, id)), parseOpen(search, form));
}

/** The same for any list: `href` makes its address with a record, and `wanted` is what the present one says. */
export function usePanel(href: PanelState['href'], wanted: string): PanelState {
  const tab = useTab()?.key;
  const unsaved = useUnsaved(({ forms }) => tab !== undefined && Object.values(forms).includes(tab));
  const [view, show] = useState('details');
  /** `before` is what the address still says for a moment after a new record was saved. */
  const [at, setAt] = useState<{ id: string; key: number; before: string | null }>({ id: wanted, key: 0, before: null });
  if (at.before !== null && wanted === at.id) setAt({ ...at, before: null });
  /** The record whose form was asked for. */
  const [toEdit, setToEdit] = useState<string | null>(null);
  const moved = wanted !== at.id && wanted !== at.before;
  const leave = () => setAt({ id: wanted, key: at.key + 1, before: null });
  if (moved && !unsaved) leave();
  return {
    id: at.id, key: at.key, view, show, href,
    open: (id, { edit, view: part } = {}) => {
      setToEdit(edit ? String(id) : null);
      if (edit || part) show(edit ? 'details' : part!);
      pushAddress(href(id));
    },
    editWanted: toEdit !== null && toEdit === at.id,
    editTaken: () => setToEdit(null),
    close: () => pushAddress(href('')),
    saved: (id) => { setAt({ id: String(id), key: at.key, before: at.id }); replaceAddress(href(id)); },
    asking: moved && unsaved,
    leave,
    stay: () => { setToEdit(null); replaceAddress(href(at.id)); },
  };
}
