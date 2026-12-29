import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { type Question, type SaveQuestion, useSaveQuestion } from '@/common/components/feedback/saveQuestion';
import type { TableChanges } from './tableDrafts';

export type QuestionOptions<T> = {
  /** What messages call the row. */
  name: (row: T) => string;
  /** Another question before saving than the usual one, which comes when this gives nothing. Asked once for the whole table. */
  question?: SaveQuestion | ((changes: TableChanges<T>) => SaveQuestion | undefined);
  /** What deleting means here, for the question before saving. */
  deleteText?: string;
};

/** The question before a table is saved, with the names of what it deletes. */
export function useTableQuestion<T>({ name, question, deleteText }: QuestionOptions<T>) {
  const t = useTranslations('common');
  const complete = useSaveQuestion();
  /** It stays for the text while its window closes. */
  const [asked, setAsked] = useState<Question & { open: boolean } | null>(null);
  /** It was answered with yes. Sent once its window is gone, because a refusal takes the keyboard to a cell. */
  const agreed = useRef(false);

  /** One question for all: what a screen asks itself is a part of the one about deleting. */
  function aboutDeleting(deleted: T[], others: number, own: SaveQuestion | undefined): SaveQuestion {
    const rest = (typeof own === 'string' ? own : own?.text) ?? (others > 0 && t('saveOthersText', { count: others }));
    return {
      title: t('deleteRowsTitle', { count: deleted.length }), action: t('save'), danger: true,
      text: [t('deleteRowsText', { names: deleted.map(name).join(', ') }), deleteText, rest].filter(Boolean).join(' '),
    };
  }
  function ask(changes: TableChanges<T>) {
    const others = changes.added.length + changes.changed.length;
    const own = typeof question === 'function' ? question(changes) : question;
    setAsked({ ...complete(changes.deleted.length ? aboutDeleting(changes.deleted, others, own) : own, others), open: true });
  }
  return {
    asked, ask,
    answer: (yes: boolean) => { setAsked((now) => now && { ...now, open: false }); agreed.current = yes; },
    /** Whether it was answered with yes, once for each answer. */
    takeAnswer: () => { const yes = agreed.current; agreed.current = false; return yes; },
  };
}
