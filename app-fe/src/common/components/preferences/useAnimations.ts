'use client';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';

/** Whether things move, and how the user changes that. `keep` is useKeepOwn, as it is. */
export type Animations = { on: boolean; keep: { mutate: (on: boolean, options: { onError: (error: unknown) => void }) => void } };

export function useAnimations({ on, keep }: Animations) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  const choose = (next: boolean) => keep.mutate(next, {
    onError: (error) => void import('@/common/ui/sonner').then(({ toast }) => toast.error(`${t('animationsNotSaved')} ${errorText.message(error)}`)),
  });
  return [on, choose] as const;
}
