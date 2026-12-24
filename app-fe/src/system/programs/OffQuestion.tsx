import { useLocale, useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { nameIn } from '@/common/menu/names';
import type { Program } from './types';

/** Asked before a program is turned off, because that counts for every company at once. Turning it on asks nothing. */
export function OffQuestion({ program, open, onAnswer }: { program: Program; open: boolean; onAnswer: (yes: boolean) => void }) {
  const t = useTranslations('programs');
  const name = nameIn(program, useLocale());
  return (
    <ConfirmDialog open={open} title={t('offTitle', { name })} text={program.sold ? t('offText', { count: program.packages }) : t('offEveryText')} action={t('turnOff')}
      onCancel={() => onAnswer(false)} onConfirm={() => onAnswer(true)} />
  );
}
