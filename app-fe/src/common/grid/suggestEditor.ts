import { builtinEditors, type EditorFactory } from 'gridnova';

/** gridnova's own `combo`, which gives up a text that is none of its options. This one keeps it: the options are only suggestions. */
export const suggestEditor: EditorFactory = (params) => {
  const editor = builtinEditors.combo!(params);
  const box = editor.el.querySelector('input')!;
  box.setAttribute('aria-label', params.column.header);
  return { ...editor, getValue: () => box.value.trim() };
};
