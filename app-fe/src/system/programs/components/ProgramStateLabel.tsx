import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import type { Program } from '../types';

/** Whether a program can be used at all. */
export function ProgramStateLabel({ program: { active } }: { program: Program }) {
  return <StatusLabel tone={active ? 'success' : 'neutral'}>{useTranslations('programs')(active ? 'on' : 'off')}</StatusLabel>;
}
