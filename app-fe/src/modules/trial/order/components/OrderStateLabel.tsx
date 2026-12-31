'use client';
import { useTranslations } from 'next-intl';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import type { OrderState } from '../types';

const TONES = { DRAFT: 'neutral', CONFIRMED: 'info', ISSUED: 'success', CANCELLED: 'destructive' } as const;

export function OrderStateLabel({ state }: { state: OrderState }) {
  const t = useTranslations('demoOrder');
  return <StatusLabel tone={TONES[state]}>{t(`states.${state}`)}</StatusLabel>;
}
