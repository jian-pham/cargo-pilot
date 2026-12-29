'use client';
import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/record/StatusLabel';

export function ActiveLabel({ active }: { active: boolean }) {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  return <StatusLabel tone={active ? 'success' : 'neutral'}>{active ? system('ACTIVE') : t('inactive')}</StatusLabel>;
}
