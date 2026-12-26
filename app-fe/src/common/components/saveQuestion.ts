'use client';
import { useTranslations } from 'next-intl';

export type Question = { title: string; text: string; action: string; /** Saving takes something away that is hard to get back. The button is red. */ danger?: boolean };
/** What a screen asks before it saves: its own message, or more of the question. Whatever it leaves out is the usual. */
export type SaveQuestion = string | Partial<Question>;

/** Completes the question that comes before every save. `count` for a table: how many rows are saved. */
export function useSaveQuestion() {
  const t = useTranslations('common');
  return (own?: SaveQuestion, count?: number): Question => ({
    title: t('saveTitle'), text: count === undefined ? t('saveText') : t('saveRowsText', { count }), action: t('save'), danger: false,
    ...(typeof own === 'string' ? { text: own } : own),
  });
}
