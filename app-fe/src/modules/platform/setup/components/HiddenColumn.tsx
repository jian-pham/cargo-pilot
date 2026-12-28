'use client';
import { useTranslations } from 'next-intl';
import type { ColumnsOption } from '../../options/types';
import type { DraftState } from '../useDraft';
import { Toggle } from './Toggle';

/** Whether the list leaves the column out. Some always stay. */
export function HiddenColumn({ name, columns, draft }: { name: string; columns?: ColumnsOption; draft: DraftState }) {
  const t = useTranslations('setup');
  if (columns?.columns.find((column) => column.name === name)?.fixed) return <p className="text-muted-foreground">{t('fixed')}</p>;
  const column = draft.columns.find((one) => one.name === name);
  if (!column) return null;
  return <Toggle testId="setup-hidden" label={t('hidden')} help={t('hiddenHelp')} checked={column.hidden} disabled={draft.sending} onChange={(next) => draft.hide(name, next)} />;
}
