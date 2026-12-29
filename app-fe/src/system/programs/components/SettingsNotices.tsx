'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useFormContext } from '@/common/form/context';

type Props = {
  /** Says so until something is changed again. */
  saved: boolean;
  /** Why nothing can be saved now. */
  waits?: string;
  save: { isError: boolean; error: unknown };
  /** Said while the form itself knows what is wrong, in place of the last answer of the backend. */
  wrong?: string;
  onReload: () => void;
};

/** Above settings that are saved together: how the last save went, and what stands in the way of the next one. */
export function SettingsNotices({ saved, waits, save, wrong, onReload }: Props) {
  const common = useTranslations('common');
  const form = useFormContext();
  return (
    <>
      {saved && <form.Subscribe selector={(state) => state.isDefaultValue}>{(same) => same && <Notice tone="success">{common('saved')}</Notice>}</form.Subscribe>}
      {waits && <Notice tone="warning">{waits}</Notice>}
      {save.isError && !wrong && <SaveFailure error={save.error} onReload={onReload} />}
      {wrong && <Notice tone="error">{wrong}</Notice>}
    </>
  );
}
