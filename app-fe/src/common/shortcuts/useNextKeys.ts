import { useEffect, useRef } from 'react';
import { pressed } from './keys';

/** Hears every key before the page and the dialog do, until it is taken away. */
export function useNextKeys(on: boolean, onKeys: (keys: string) => void, onStop: () => void) {
  const latest = useRef({ onKeys, onStop });
  useEffect(() => { latest.current = { onKeys, onStop }; });
  useEffect(() => {
    if (!on) return;
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      const keys = pressed(event);
      if (keys === 'escape') latest.current.onStop();
      else if (keys) latest.current.onKeys(keys);
    };
    const onPointer = () => latest.current.onStop();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointer, true);
    };
  }, [on]);
}
