import type { MenuItem } from 'gridnova-react';
import type { LucideIcon } from 'lucide-react';
import { createRoot } from 'react-dom/client';

export type RowAction = {
  /** Also names it for tests: `data-id="action-row-{key}"`. */
  key: string;
  label: string;
  icon: LucideIcon;
  run: () => void;
  /** Shown in grey: it makes sense here, but not now. */
  disabled?: boolean;
};
/** What can be done with the record of a row, besides the buttons above the list and in the side panel (ADR 0026). */
export type RowActions<T> = {
  /** The menu of a right click. An entry that this user may not use, or that makes no sense for this record, is left out. */
  of: (row: T) => RowAction[];
  /** A double click, or Enter. Leave it out where nothing opens; a list with `editing` opens the editors of the row instead. */
  open?: (row: T) => void;
  /** For a row that only holds others: the same then opens or closes what is below it, as gridnova does in a tree of its own. Ours are flat lists to it. */
  flip?: (row: T) => (() => void) | undefined;
  /** Whether the record is open beside the list: its row is then marked. */
  isOpen?: (row: T) => boolean;
};

/** Our entries as those of the menu of gridnova, which draws elements and not components. `run` gets the key, because the row may be another object by then. */
export const menuItems = (actions: RowAction[], run: (key: string) => void): MenuItem[] => actions.map(({ key, label, icon: Icon, disabled }) => ({
  id: `action-row-${key}`, label, disabled, action: () => run(key),
  icon: () => { const box = document.createElement('span'); box.className = 'gn-icon'; createRoot(box).render(<Icon aria-hidden />); return box; },
}));
