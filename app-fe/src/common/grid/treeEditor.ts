import { type EditorFactory, treeSelectEditor } from 'gridnova';

const tree = treeSelectEditor();
/**
 * gridnova's own `treeselect`. Version a0012df leaves two things open: its box is called "Search" instead of the column, and a tree opened
 * with the mouse does not scroll to the present choice. Take this away when the package does them itself.
 */
export const treeEditor: EditorFactory = (params) => {
  const editor = tree(params);
  const box = editor.el.querySelector('input')!;
  box.setAttribute('aria-label', params.column.header);
  editor.el.addEventListener('mousedown', () => {
    document.getElementById(box.getAttribute('aria-controls')!)?.querySelector('.gn-current')?.scrollIntoView({ block: 'nearest' });
  });
  return editor;
};
