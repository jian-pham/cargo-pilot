'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { Button } from '@/common/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/common/ui/dialog';

type Props = { action: string; name: string; title: string; text: string; wide?: boolean; children: (close: () => void) => ReactNode };

/** A button and the form it opens. Closing forgets what was typed; a click beside the dialog does not close it. `name` is for tests. */
export function FormDialog({ action, name, title, text, wide, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" data-testid={`action-${name}`} onClick={() => setOpen(true)}>{action}</Button>
      <Dialog open={open} onOpenChange={setOpen} disablePointerDismissal>
        <DialogContent data-testid={`dialog-${name}`} className={wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}>
          <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{text}</DialogDescription></DialogHeader>
          {children(() => setOpen(false))}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The end of a form in a dialog: what the backend refused, and the way out. */
export function DialogEnd({ error, onCancel, children }: { error: unknown; onCancel: () => void; children: ReactNode }) {
  const cancel = useTranslations('common')('cancel');
  const errorText = useErrorText();
  return (
    <>
      {error != null && <Notice tone="error">{errorText.message(error)}</Notice>}
      <div className="flex justify-end gap-2"><Button variant="outline" data-testid="action-cancel" onClick={onCancel}>{cancel}</Button>{children}</div>
    </>
  );
}
