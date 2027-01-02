import { builtinEditors, type CellEditor, type EditorFactory, type EditorParams, type RowData } from 'gridnova';

/**
 * gridnova's own `combo`, which looks for what was typed only in the texts of its list, and takes the marked line of the list on Enter and Tab. Here the value of an option that
 * was typed in full counts before that, and an emptied box stays empty, unless the arrows went to another line.
 */
function typedCombo(params: EditorParams<RowData>) {
  const editor: CellEditor = builtinEditors.combo!(params);
  const box = editor.el.querySelector('input')!;
  box.setAttribute('aria-label', params.column.header);
  const named = (text: string) => params.column.optionsFor(params.row).find(({ value }) => String(value).toLowerCase() === text.trim().toLowerCase());
  /** What was typed since the list was last gone through. */
  let typed = params.initialKey;
  box.addEventListener('input', () => { typed = box.value; });
  // After the listener of the combo, which has put the marked line into the box by now, and before the table reads it.
  box.addEventListener('keydown', ({ key }) => {
    if (key === 'ArrowDown' || key === 'ArrowUp') typed = undefined;
    if ((key !== 'Enter' && key !== 'Tab') || typed === undefined) return;
    if (!typed.trim()) box.value = '';
    else box.value = named(typed)?.label ?? box.value;
  });
  return { editor, box, named };
}

/** One of the options, such as a charge or a currency. What is none of them leaves the cell as it was. */
export const codeEditor: EditorFactory = (params) => {
  const { editor, box, named } = typedCombo(params);
  return { ...editor, getValue: () => (named(box.value) ?? { value: editor.getValue() ?? '' }).value };
};

/** Any text: the options are only suggestions. */
export const suggestEditor: EditorFactory = (params) => {
  const { editor, box } = typedCombo(params);
  return { ...editor, getValue: () => box.value.trim() };
};
