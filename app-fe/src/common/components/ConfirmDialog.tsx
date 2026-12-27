'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/common/ui/alert-dialog';

type Props = {
  open: boolean; title: string; text: ReactNode; action: string; onConfirm: () => void; onCancel: () => void;
  /** What the other button says, when "Cancel" would not say what happens. */
  cancel?: string;
  /** False for what does no harm, such as saving: the button is not red, and Enter presses it. */
  danger?: boolean;
  /** The window is gone and the keyboard is back where it was. For what moves the keyboard itself. */
  onClosed?: () => void;
};

/** Asks before something is done, most often something that cannot be undone. In a tab it covers that tab only, and is still there when the user comes back. `action` names what happens, such as "Delete", never "OK". */
export function ConfirmDialog({ open, title, text, action, onConfirm, onCancel, cancel, danger = true, onClosed }: Props) {
  const confirm = useRef<HTMLButtonElement>(null);
  const usual = useTranslations('common')('cancel');
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) onCancel(); }} onOpenChangeComplete={(now) => { if (!now && onClosed) setTimeout(onClosed); }}>
      <AlertDialogContent initialFocus={danger ? undefined : confirm}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="action-cancel">{cancel ?? usual}</AlertDialogCancel>
          <AlertDialogAction ref={confirm} variant={danger ? 'destructive' : 'default'} data-testid="action-confirm" onClick={onConfirm}>{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
