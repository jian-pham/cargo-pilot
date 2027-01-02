import { useEffect, useRef } from 'react';
import { useTabPlace } from './tab-context';

/** Whether the component is still there, for what goes on after a save: its tab may have been closed or refreshed meanwhile. */
export function useIsShown() {
  const shown = useRef(false);
  useEffect(() => {
    shown.current = true;
    return () => { shown.current = false; };
  }, []);
  return () => shown.current;
}

/** Whether its tab is the one that the user looks at, for what would take them to another page after a save. */
export function useIsInSight() {
  const tab = useTabPlace();
  const isShown = useIsShown();
  return () => isShown() && (tab?.isActive() ?? true);
}
