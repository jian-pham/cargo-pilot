import type { Grid } from 'gridnova';

/**
 * Says on the grid itself whether it shows a row that the user is on (`cp-has-row`) and several selected cells (`cp-has-range`), for grid.css.
 * Asked there with `:has` of the whole grid, every arrow key made the browser work out the style of all its cells anew. Read from what is drawn,
 * because gridnova tells nobody when other rows take the focus away.
 */
export function markState<T>({ root }: Grid<T>) {
  const mark = () => {
    root.classList.toggle('cp-has-row', root.querySelector('.gn-row-focused') !== null);
    root.classList.toggle('cp-has-range', root.querySelector('.gn-cell-range') !== null);
  };
  const observer = new MutationObserver(mark);
  observer.observe(root, { subtree: true, childList: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}
