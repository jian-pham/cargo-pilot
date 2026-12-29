import { type RefObject, useEffect } from 'react';
import type { GridApi } from '../CargoDataGrid';

/** Brings a row into sight: `at` is its place, or -1, and `key` what names it. `box` holds the grid. */
export function useScrollToRow<T>(grid: GridApi<T> | null, box: RefObject<HTMLElement | null>, at: number, key: string | number | undefined) {
  useEffect(() => {
    if (at < 0 || !grid) return;
    grid.scrollToRow(at);
    // That scrolls inside the grid only, and the grid may itself reach below the screen. It draws its rows a little later, so for some
    // frames the row is looked for by its key: what stands at that place now may still be another one.
    let left = 10;
    let frame = requestAnimationFrame(function show() {
      box.current?.querySelector(`[data-row-id="${CSS.escape(String(key))}"]`)?.scrollIntoView({ block: 'nearest' });
      if (--left) frame = requestAnimationFrame(show);
    });
    return () => cancelAnimationFrame(frame);
  }, [grid, box, at, key]);
}
