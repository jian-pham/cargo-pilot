'use client';
import { useTranslations } from 'next-intl';
import { type ComponentProps, useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import type { Question } from '@/common/components/feedback/saveQuestion';
import { useOpts } from '@/common/logic/opts';
import { Button } from '@/common/ui/button';

/** What the options say of a button, by its name: `button.delete` in a sheet. */
export function useGateButton(name: string) {
  const t = useTranslations();
  const opts = useOpts();
  const question = opts.question(name);
  return { shown: opts.shows(name, 'button'), locked: opts.locks(name, 'button'), question: question && t(question) };
}

type Props = Omit<ComponentProps<typeof Button>, 'name' | 'onClick'> & { name: string; /** An option can have another text for it. */ question: Question; onPress: () => void };

/** A button that asks before it does something, and that options hide, lock, or let ask something else. */
export function GateButton({ name, question, onPress, disabled, ...props }: Props) {
  const { shown, locked, question: other } = useGateButton(name);
  const [asking, setAsking] = useState(false);
  if (!shown) return null;
  return (
    <>
      <Button variant="outline" data-testid={`action-${name}`} disabled={disabled || locked} onClick={() => setAsking(true)} {...props} />
      <ConfirmDialog open={asking} {...question} text={other ?? question.text} onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); onPress(); }} />
    </>
  );
}
