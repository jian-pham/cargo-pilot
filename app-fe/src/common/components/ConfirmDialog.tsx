'use client';
import { useTranslations } from 'next-intl';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/common/ui/alert-dialog';

type Props = { open: boolean; title: string; text: string; action: string; onConfirm: () => void; onCancel: () => void };

/** Asks before something that cannot be undone. In a tab it covers that tab only, and is still there when the user comes back. `action` names what happens, such as "Delete", never "OK". */
export function ConfirmDialog({ open, title, text, action, onConfirm, onCancel }: Props) {
  const cancel = useTranslations('common')('cancel');
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) onCancel(); }}>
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
