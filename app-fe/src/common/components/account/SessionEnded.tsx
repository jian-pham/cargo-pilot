'use client';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useEnded } from '@/common/api/resume';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useUnsaved } from '@/common/navigation/unsaved';
import { Button } from '@/common/ui/button';
import { Dialog, DialogDescription, DialogHeader, DialogOverlay, DialogPopup, DialogPortal, DialogTitle } from '@/common/ui/dialog';
import { Input } from '@/common/ui/input';
import { Notice } from '../feedback/Notice';
import { FailureNotice } from '../feedback/SaveFailure';

type Props = {
  loginId: string;
  /** False when the password is wrong. */
  signIn: (password: string) => Promise<boolean>;
  wrong: string;
};

/**
 * Signing in again on top of the page, so that what was typed stays (02-design/frontend-errors.md). Only the same user can: the page
 * shows what they may see. It hides the page, because nobody is signed in. It stands once in the shell of each site.
 */
export function SessionEnded(props: Props) {
  const t = useTranslations('login');
  const answer = useEnded((state) => state.answer);
  // Neither Escape nor a click outside closes it: there is no session to go back to.
  return (
    <Dialog open={answer !== null}>
      <DialogPortal>
        <DialogOverlay className="bg-sunken" />
        <DialogPopup data-testid="session-ended">
          <DialogHeader>
            <DialogTitle>{t('sessionEnded')}</DialogTitle>
            <DialogDescription>{t('typedTextStays')}</DialogDescription>
          </DialogHeader>
          {answer && <PasswordForm {...props} answer={answer} />}
        </DialogPopup>
      </DialogPortal>
    </Dialog>
  );
}

function PasswordForm({ loginId, signIn, wrong, answer }: Props & { answer: (signedIn: boolean) => void }) {
  const t = useTranslations('login');
  const password = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const form = useAppForm({
    defaultValues: { password: '' },
    onSubmit: async ({ value }) => {
      setError(null);
      setFailure(null);
      try {
        if (await signIn(value.password)) return answer(true);
        setError(wrong);
        password.current?.select();
      } catch (caught) {
        setFailure(caught);
      }
    },
  });
  function leave() {
    // Agreed to here: the browser need not ask once more.
    useUnsaved.setState({ forms: {} });
    answer(false);
  }
  return (
    <form.AppForm>
      <form.Frame confirm={false} method="post" className="grid gap-4">
        {error && <Notice tone="error">{error}</Notice>}
        {failure !== null && <FailureNotice error={failure} />}
        <p className="font-medium wrap-break-word">{loginId}</p>
        {/* Out of sight but not type="hidden": a password manager needs it to find the right password. */}
        <Input name="loginId" value={loginId} autoComplete="username" readOnly tabIndex={-1} aria-hidden className="sr-only" />
        <form.AppField name="password" validators={{ onSubmit: required }}>
          {(field) => <field.TextInput ref={password} label={t('password')} type="password" autoComplete="current-password" autoFocus />}
        </form.AppField>
        <form.SubmitButton>{t('submit')}</form.SubmitButton>
        <Button variant="ghost" data-testid="action-leave" onClick={leave}>{t('leaveWithoutText')}</Button>
      </form.Frame>
    </form.AppForm>
  );
}
