import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/StatusLabel';
import type { Program } from './types';

/** Whether a program can be used at all. */
export function StateLabel({ program: { active, reserved } }: { program: Program }) {
  return <StatusLabel tone={active ? 'success' : 'neutral'}>{useTranslations('programs')(reserved ? 'notBuilt' : active ? 'on' : 'off')}</StatusLabel>;
}
