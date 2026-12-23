import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/StatusLabel';

export type State = 'PREPARING' | 'ACTIVE' | 'SUSPENDED' | 'CLOSED';
const TONES = { PREPARING: 'info', ACTIVE: 'success', SUSPENDED: 'warning', CLOSED: 'neutral' } as const;

/** The state of a customer or a tenant. */
export function StateLabel({ state }: { state: State }) {
  return <StatusLabel tone={TONES[state]}>{useTranslations('system')(state)}</StatusLabel>;
}
