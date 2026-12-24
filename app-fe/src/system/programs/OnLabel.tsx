import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/StatusLabel';

/** Whether a program can be used at all. */
export function OnLabel({ on }: { on: boolean }) {
  return <StatusLabel tone={on ? 'success' : 'neutral'}>{useTranslations('programs')(on ? 'on' : 'off')}</StatusLabel>;
}
