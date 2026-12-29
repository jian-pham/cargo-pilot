import { useEffect, useRef } from 'react';

/** The newest value, for what the grid calls later. */
export function useLatest<V>(value: V) {
  const latest = useRef(value);
  useEffect(() => { latest.current = value; });
  return latest;
}
