import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import type { GridApi } from '../CargoDataGrid';

/** A row of one line, in pixels. */
export const ROW = 36;
/** A list higher than this many plain rows scrolls inside the grid, below its heading. */
const MOST_ROWS = 15;
const heightOf = (rows: number) => Math.min(rows, ROW * MOST_ROWS) + ROW + 2;

/**
 * The height of a list: that of its rows, up to a limit. `box` holds the grid. `api` is the same as `grid`, but known as soon as the grid
 * is there: its cells say how high they are before the list is drawn again.
 */
export function useListHeight<T>(grid: GridApi<T> | null, api: RefObject<GridApi<T> | null>, box: RefObject<HTMLElement | null>) {
  const heights = useRef(new Map<string | number, number>());
  const [tall, setTall] = useState<ReadonlyMap<string | number, number>>(new Map());
  // The grid would measure a row before React has drawn into it, so a cell with long text says how high it is.
  const drawn = useCallback((id: string | number, height: number) => {
    if (height <= (heights.current.get(id) ?? ROW)) return;
    heights.current.set(id, height);
    api.current?.setRowHeight(id, height);
    setTall(new Map(heights.current));
  }, [api]);

  // Columns wider than the list bring a horizontal scrollbar. The list is as high as its rows, so without room for it a vertical one came too.
  const [bar, setBar] = useState(0);
  useEffect(() => {
    const scroller = grid && box.current?.querySelector<HTMLElement>('.gn-scroller');
    if (!scroller) return;
    const observer = new ResizeObserver(() => setBar(scroller.offsetHeight - scroller.clientHeight));
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [grid, box]);

  return {
    drawn,
    /** As high as these rows. Without any there is room for the words that say so. */
    fitting: (keys: (string | number)[]) => heightOf(keys.length ? keys.reduce<number>((sum, key) => sum + (tall.get(key) ?? ROW), 0) : ROW * 5) + bar,
    /** The most, whatever the rows. */
    full: heightOf(Infinity) + bar,
  };
}
