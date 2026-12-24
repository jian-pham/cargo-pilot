import { type EditorFactory, type GridPlugin, treeLabel, type TreeOption, treeSelectEditor } from 'gridnova';

/**
 * gridnova's own `treeselect`, for a row that is edited as a whole. Version 6d32f53 leaves three things open there: a click in the tree
 * neither shows the choice in the box nor closes the tree, a tree opened with the mouse does not scroll to the present choice, and the
 * box is called "Search" instead of the column. Take this away when the package does them itself.
 */
const inRow: EditorFactory = (params) => {
  const { tree } = (params.column.def as { treeSelect: { tree: (row: unknown) => TreeOption[] } }).treeSelect;
  const editor = treeSelectEditor()({
    ...params,
    commit: () => {
      box.value = '';
      box.placeholder = treeLabel(tree(params.row), editor.getValue());
      // Without the focus the tree closes, and the box gets it back at once.
      box.blur();
      box.focus();
      params.commit();
    },
  });
  const box = editor.el.querySelector('input')!;
  box.setAttribute('aria-label', params.column.header);
  editor.el.addEventListener('mousedown', () => {
    document.getElementById(box.getAttribute('aria-controls')!)?.querySelector('.gn-current')?.scrollIntoView({ block: 'nearest' });
  });
  return editor;
};

export const PLUGINS: GridPlugin<never>[] = [{ name: 'tree-in-row', init: (grid) => { grid.registerEditor('treeselect', inRow as unknown as EditorFactory<never>); } }];
