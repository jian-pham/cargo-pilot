'use client';
import { useTranslations } from 'next-intl';
import { useTab } from '@/common/navigation/tab-context';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/common/ui/alert-dialog';

type Props = { open: boolean; title: string; text: string; action: string; onConfirm: () => void; onCancel: () => void };

/** Asks before something that cannot be undone. `action` names what happens, such as "Delete", never "OK". */
export function ConfirmDialog({ open, title, text, action, onConfirm, onCancel }: Props) {
  const cancel = useTranslations('common')('cancel');
  // It blocks the page while it is open, so it waits when the user leaves its tab, such as with Back.
  const shown = useTab()?.active ?? true;
  return (
    <AlertDialog open={open && shown} onOpenChange={(next) => { if (!next && shown) onCancel(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="action-cancel">{cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" data-testid="action-confirm" onClick={onConfirm}>{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
