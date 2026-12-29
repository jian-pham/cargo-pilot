import type { EditorFactory } from 'gridnova';

/**
 * For a value that is more than one cell can hold: it opens a window of the screen, with the `open` of the column, and is closed by then. The
 * window writes with `table.write`, so what was chosen there waits in the table like everything else that is typed.
 */
export const dialogEditor: EditorFactory = (params) => {
  const { open } = params.column.def as { open?: (line: unknown) => void };
  const el = document.createElement('div');
  el.className = 'gn-editor';
  el.tabIndex = -1;
  let gone = false;
  let asked = false;
  return {
    el,
    focus: () => {
      el.focus();
      if (asked) return;
      asked = true;
      // The grid has not finished opening the cell yet. The keyboard is back on the cell before the window takes it, so it returns there.
      setTimeout(() => { if (!gone) { params.cancel(); open?.(params.row); } });
    },
    getValue: () => params.value,
    destroy: () => { gone = true; },
  };
};
