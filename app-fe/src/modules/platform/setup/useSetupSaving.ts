'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { type Question, useSaveQuestion } from '@/common/components/feedback/saveQuestion';
import { useShortcuts } from '@/common/shortcuts';
import { toast } from '@/common/ui/sonner';
import type { DraftState } from './useDraft';

type Options = { draft: DraftState; /** Our name of a field. */ oursOf: (name: string) => string; onChoose: (name: string) => void };

/** Asks before the draft is saved, or something is taken back, and says how it ended. `asked` is the question. */
export function useSetupSaving({ draft, oursOf, onChoose }: Options) {
  const t = useTranslations('setup');
  const common = useTranslations('common');
  const question = useSaveQuestion();
  const [asked, setAsked] = useState<Question & { open: boolean; run: () => void } | null>(null);

  const ask = (what: Question, run: () => void) => setAsked({ ...what, open: true, run });
  const finish = async (sent: ReturnType<DraftState['save']>) => {
    const stopped = await sent;
    if (!stopped) toast.success(common('saved'));
    // The reason stands at the input of that name.
    else if (stopped.field !== null) onChoose(stopped.field);
  };
  const save = () => ask(question(t(draft.locks ? 'saveLocked' : 'saveText')), () => void finish(draft.save()));
  /** The columns with null, else the name of a field. */
  const takeBack = (field: string | null) => ask(
    question(field === null ? { title: t('columnsBackTitle'), text: t('columnsBackText'), action: t('columnsBack') } : { title: t('nameBackTitle'), text: t('nameBackText', { name: oursOf(field) }), action: t('nameBack') }),
    () => void finish(draft.takeBack(field)),
  );
  const canSave = draft.waits && !draft.sending;
  useShortcuts(canSave ? { 'form.save': save } : {});

  return { asked, close: () => setAsked((now) => now && { ...now, open: false }), save, takeBack };
}
