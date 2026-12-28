import { useEffect } from 'react';

/** While the mouse is `pressing`, waits for it to be let go. `rest` must be the same function at every drawing. */
export function useEndOfPress(pressing: boolean, rest: (rows: null) => void) {
  useEffect(() => {
    if (!pressing) return;
    // The click and the drop come right after the mouse is let go, before the timer.
    const letGo = () => setTimeout(() => rest(null));
    const ends = ['pointerup', 'pointercancel', 'blur'] as const;
    for (const end of ends) window.addEventListener(end, letGo);
    return () => { for (const end of ends) window.removeEventListener(end, letGo); };
  }, [pressing, rest]);
}
