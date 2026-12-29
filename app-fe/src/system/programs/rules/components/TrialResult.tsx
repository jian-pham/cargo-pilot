'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { useFieldTexts } from '../../buttons/button-texts';
import type { Rule, TrialAnswer } from '../../types';

/** What the rule did to the values that were tried. */
export function TrialResult({ rule: { action, field }, answer: { met, value, message } }: { rule: Rule; answer: TrialAnswer }) {
  const t = useTranslations('programRules');
  const at = useFieldTexts().field(field);
  if (!met) return <Notice tone="info">{t('trial.nothing')}</Notice>;
  if (action === 'FILL') return <Notice tone="success">{t('trial.FILL', { field: at, value: value ?? '' })}</Notice>;
  return <Notice tone={action === 'WARN' ? 'warning' : 'error'}>{t(`trial.${action}`, { field: at, message: message ?? '' })}</Notice>;
}
