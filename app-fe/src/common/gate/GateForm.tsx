'use client';
import { Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice, SaveFailure } from '@/common/components/feedback/SaveFailure';
import { NewButton } from '@/common/components/record/NewButton';
import { useNavigate } from '@/common/navigation/links';
import { freeNewRecord } from '@/common/navigation/tabs';
import { GateButton, useGateButton } from './GateButton';
import { fieldOf, refusedNames } from './parts';
import type { GateRecord } from './spec';
import { isHidden } from './stages';
import { useGateText } from './useGateText';
import type { OpenGate } from './useScreenGate';

type Props<R extends GateRecord, V extends object, I extends object> = { open: OpenGate<R, V, I>; canWrite: boolean; children: (rests: boolean) => ReactNode };

/** What every record has around its fields: its name, New, Delete and Save, and what was refused. */
export function GateForm<R extends GateRecord, V extends object, I extends object>({ open, canWrite, children }: Props<R, V, I>) {
  const { gate, saved, title, form, opts, save, remove, latest, renew, prepare, reload, deleteRecord } = open;
  const t = useTranslations('gate');
  const common = useTranslations('common');
  const failures = useTranslations('failures');
  const text = useGateText(gate.texts);
  const nav = useNavigate();
  const toCreate = useGateButton('new');
  const toSave = useGateButton('save');
  const named = (error: unknown, which: (name: string) => boolean) => refusedNames(error).filter(which).map((name) => ({ name, label: text(fieldOf(name)) }));
  const hidden = isHidden(gate, opts);
  const loading = remove.isPending || latest.isPending || renew.isPending;
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} prepare={prepare} className="grid min-w-0 grid-cols-1 gap-4">
        <header className="flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-xl font-semibold">{title}</h1>
          {canWrite && (
            <>
              {saved && toCreate.shown && <NewButton disabled={toCreate.locked} onClick={() => nav.push(freeNewRecord(gate.program))} />}
              {saved && (
                <GateButton name="delete" disabled={loading} question={{ title: t('deleteTitle', { title }), text: text('deleteText'), action: common('delete'), danger: true }} onPress={() => void deleteRecord(saved)}>
                  <Trash2Icon aria-hidden />{common('delete')}
                </GateButton>
              )}
              {toSave.shown && <form.SubmitButton disabled={loading || toSave.locked}>{common('save')}</form.SubmitButton>}
            </>
          )}
        </header>
        {!canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
        {remove.isError && <SaveFailure error={remove.error} notDrawn={named(remove.error, () => true)} onSettings={() => renew.mutate()} />}
        {save.isError && (
          <SaveFailure error={save.error} notDrawn={named(save.error, (name) => hidden(fieldOf(name)))} onReload={saved ? () => void reload(saved.id) : undefined} onSettings={() => renew.mutate()} />
        )}
        {(renew.isError || latest.isError) && <FailureNotice error={renew.error ?? latest.error} before={failures('notRefreshed')} />}
        {renew.isSuccess && <Notice tone="info">{t('settingsLoaded')}</Notice>}
        <form.Fields canWrite={canWrite && !loading} className="grid grid-cols-1 gap-4">
          <form.Subscribe selector={({ isSubmitting }) => isSubmitting}>{(busy) => children(busy || loading || !canWrite)}</form.Subscribe>
        </form.Fields>
      </form.Frame>
    </form.AppForm>
  );
}
