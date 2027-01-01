'use client';
import { createContext, useContext } from 'react';
import type { Gate, GateRecord } from './spec';

type Around = Pick<Gate<GateRecord, object, object>, 'texts' | 'lines' | 'parts' | 'above'> & { part: string; setPart: (part: string) => void };
export const GateContext = createContext<Around | null>(null);

/** The gate around a part, such as a table or the tabs. */
export function useGate() {
  const gate = useContext(GateContext);
  if (!gate) throw new Error('This part belongs inside a ScreenGate.');
  return gate;
}
