'use client';
import { useCallback, useEffect, useState } from 'react';
import type { ScreenProps } from '@/common/navigation/page';
import { useTried } from '../../order/useTried';
import { BlForm } from '../form/BlForm';
import { blGate, type OpenBl } from '../gate';
import { BlBreaks } from './BlBreaks';
import { BlSwitches } from './BlSwitches';
import { breakGate, type Fault } from './faults';
import { type End, endOf, type Try } from './hooks';

/** Tells the demo above the form how a save ended. */
function SaveEnd({ save: { isSuccess, isError, error, variables, submittedAt }, onTried }: Pick<OpenBl, 'save'> & { onTried: (end: End) => void }) {
  const isNew = variables?.id === null;
  useEffect(() => { if (isSuccess || isError) onTried(endOf(error, isNew)); }, [isSuccess, isError, error, isNew, submittedAt, onTried]);
  return null;
}

/** The form of a bill with what is there to try it: options to switch, and ways to break its gate. */
export function DemoBl(screen: ScreenProps) {
  const { tried } = useTried();
  // Another gate opens the screen anew. It is this tab's alone.
  const [{ fault, gate, round }, setGate] = useState({ fault: 'none' as Fault, gate: blGate, round: 0 });
  const [last, setLast] = useState<Try>({ at: 0, end: 'nothing' });
  const onTried = useCallback((end: End) => setLast(({ at }) => ({ at: at + 1, end })), []);
  return (
    <div className="grid grid-cols-1 gap-4">
      <BlSwitches>
        <BlBreaks fault={fault} onBreak={(next) => setGate({ fault: next, gate: breakGate(next), round: round + 1 })} tried={last} onTried={onTried} canWrite={screen.can(blGate.write)} />
      </BlSwitches>
      <BlForm key={round} screen={screen} gate={gate} tried={tried} beside={({ save }) => <SaveEnd save={save} onTried={onTried} />} />
    </div>
  );
}
