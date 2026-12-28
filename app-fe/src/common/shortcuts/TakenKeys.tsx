'use client';
import { useTranslations } from 'next-intl';
import { Button } from '@/common/ui/button';
import { showKeys } from './keys';
import type { Question } from './useKeyChoice';

/** Asks whether an action may have the keys of others. */
export function TakenKeys({ question, onTake, onLeave }: { question: Question; onTake: () => void; onLeave: () => void }) {
  const t = useTranslations('shortcuts');
  return (
    <div role="alert" data-testid="shortcut-question" className="
      flex flex-wrap items-center gap-2 rounded-lg bg-warning-subtle px-3 py-2 text-warning
    ">
      <span className="min-w-0 flex-1">
        {t('taken', { keys: showKeys(question.keys), other: question.taken.map((action) => t(`actions.${action}`)).join(', '), name: t(`actions.${question.action}`) })}
      </span>
      <Button size="xs" autoFocus data-testid="action-take-keys" onClick={onTake}>{t('take')}</Button>
      <Button size="xs" variant="outline" data-testid="action-leave-keys" onClick={onLeave}>{t('leave')}</Button>
    </div>
  );
}
