'use client';
import type { ReactNode } from 'react';
import type { Chosen } from '@/common/gate/spec';
import { ScreenGate } from '@/common/gate/ScreenGate';
import type { ScreenProps } from '@/common/navigation/page';
import { blGate, type OpenBl } from '../gate';
import { BlFields } from './BlFields';

/** The last three are only for the demo around it. */
type Props = { screen: ScreenProps; gate?: typeof blGate; tried?: Chosen; beside?: (open: OpenBl) => ReactNode };

/** One bill of lading: its fields inside its gate. */
export function BlForm({ screen, gate = blGate, tried, beside }: Props) {
  return <ScreenGate of={gate} screen={screen} tried={tried}>{(open, rests) => <>{beside?.(open)}<BlFields open={open} disabled={rests} /></>}</ScreenGate>;
}
