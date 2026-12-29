'use client';
import { useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';

/** A question that waits in the tab `host`. `keys` are the tabs that it is about, `unsaved` those of them whose text would be lost. */
export type Asking = { host: string; action: 'close' | 'refresh'; keys: string[]; unsaved: string[]; names: string[] };

/** Asks before unsaved text goes with a tab. */
export function LeaveQuestion({ asking, onCancel, onConfirm }: { asking?: Asking; onCancel: () => void; onConfirm: (asking: Asking) => void }) {
  const t = useTranslations('tabs');
  const refresh = asking?.action === 'refresh';
  return (
    <ConfirmDialog open={asking !== undefined} title={t(refresh ? 'refreshTitle' : 'unsavedTitle')} text={t('unsavedText', { name: asking?.names.join(', ') ?? '' })}
      action={t(refresh ? 'refreshAnyway' : 'discard')} onCancel={onCancel} onConfirm={() => { if (asking) onConfirm(asking); }} />
  );
}
