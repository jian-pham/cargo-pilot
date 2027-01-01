'use client';
import { type ReactNode, useMemo } from 'react';
import { OptScreen } from '@/common/logic/opts';
import { useDemoOptions } from '../hooks';
import { DEMO_OPTS } from '../opts';
import { useTried } from '../useTried';
import { DemoSwitches } from './DemoSwitches';

/** The switches, and beside them a screen that follows them. `kept`: the choices that the order on it was made with, which count first. */
export function DemoPage({ kept, children }: { kept?: Record<string, string>; children: ReactNode }) {
  const { tried } = useTried();
  const chosen = useMemo(() => ({ ...tried, ...kept }), [tried, kept]);
  return (
    <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[20rem_minmax(0,1fr)]">
      <DemoSwitches query={useDemoOptions()} />
      <div className="grid min-w-0 grid-cols-1 gap-4"><OptScreen sheet={DEMO_OPTS} chosen={chosen}>{children}</OptScreen></div>
    </div>
  );
}
