'use client';
import { ScreenGate } from '@/common/gate/ScreenGate';
import type { ScreenProps } from '@/common/navigation/page';
import { useTried } from '../../order/useTried';
import { BlFields } from '../components/BlFields';
import { BlSwitches } from '../components/BlSwitches';
import { blGate } from '../gate';

export function BlForm(screen: ScreenProps) {
  const { tried } = useTried();
  return (
    <div className="grid grid-cols-1 gap-4">
      <BlSwitches />
      <ScreenGate of={blGate} screen={screen} tried={tried}>{(open, rests) => <BlFields open={open} disabled={rests} />}</ScreenGate>
    </div>
  );
}
