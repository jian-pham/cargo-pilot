'use client';
import { useTranslations } from 'next-intl';
import { useOpts } from '@/common/logic/opts';

export type Question = { title: string; text: string; action: string; /** Saving takes something away that is hard to get back. The button is red. */ danger?: boolean };
/** What a screen asks before it saves: its own message, or more of the question. Whatever it leaves out is the usual. */
export type SaveQuestion = string | Partial<Question>;

/** Completes the question that comes before every save. An option of the company can have another text for the usual one. `count` for a table: how many rows are saved. */
export function useSaveQuestion() {
  const t = useTranslations('common');
  const all = useTranslations();
  const { ask } = useOpts();
  return (own?: SaveQuestion, count?: number): Question => ({
    title: t('saveTitle'), text: ask ? all(ask) : count === undefined ? t('saveText') : t('saveRowsText', { count }), action: t('save'), danger: false,
    ...(typeof own === 'string' ? { text: own } : own),
  });
}
