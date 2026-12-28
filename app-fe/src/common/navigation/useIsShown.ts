import { useEffect, useRef } from 'react';

/** Whether the component is still there, for what goes on after a save: its tab may have been closed or refreshed meanwhile. */
export function useIsShown() {
  const shown = useRef(false);
  useEffect(() => {
    shown.current = true;
    return () => { shown.current = false; };
  }, []);
  return () => shown.current;
}
