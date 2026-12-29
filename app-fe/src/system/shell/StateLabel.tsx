import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/record/StatusLabel';

/** Of a customer only the second and the third. */
export const STATES = ['PREPARING', 'ACTIVE', 'SUSPENDED', 'CLOSED'] as const;
export type State = (typeof STATES)[number];
const TONES = { PREPARING: 'info', ACTIVE: 'success', SUSPENDED: 'warning', CLOSED: 'neutral' } as const;

/** The state of a customer or a tenant. */
export function StateLabel({ state }: { state: State }) {
  return <StatusLabel tone={TONES[state]}>{useTranslations('system')(state)}</StatusLabel>;
}
