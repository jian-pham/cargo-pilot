'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useWarnings } from '@/common/api/warnings';
import { ConfirmDialog } from './ConfirmDialog';

/** Comes after the usual question of a save, when rules of the program warn. It stands once in the shell, so that no screen can forget it. */
export function WarningQuestion() {
  const t = useTranslations('common');
  const asked = useWarnings(({ waiting }) => waiting[0]);
  /** They stay for the reader while the window closes. */
  const [shown, show] = useState(asked);
  if (asked && asked !== shown) show(asked);
  return (
    <ConfirmDialog open={!!asked} title={t('warningsTitle')} action={t('saveAnyway')} cancel={t('back')} danger={false} onConfirm={() => asked?.answer(true)} onCancel={() => asked?.answer(false)}
      text={shown?.warnings.map((warning, i) => <span key={i} className="block">{warning}</span>)} />
  );
}
