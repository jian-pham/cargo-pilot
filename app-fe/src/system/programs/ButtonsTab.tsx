'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { ApiFailure } from '@/common/api/http';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { PanelButtons } from '@/common/components/PanelButtons';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { Button } from '@/common/ui/button';
import { PageFailure } from '../shell/Failures';
import { newButton, problemsOf, type ProgramButtons, type Settings, tidy } from './button-settings';
import { ButtonEditor } from './ButtonEditor';
import { ButtonList } from './ButtonList';
import { usePrograms, useProgramButtons, useSaveProgramButtons } from './hooks';
import { nextControl } from './new-program';
import { RightsOfScreen } from './RightsOfScreen';
import type { Program } from './types';

/** The buttons of a program, in its side panel (02-design/buttons.md). They are saved together, apart from the table. */
export function ButtonsTab({ program, waits }: { program: Program; waits: boolean }) {
  const t = useTranslations('programButtons');
  // The product keeps the code only: there is nothing in the catalog that could have buttons.
  return program.reserved ? <Notice tone="info">{t('saveProgramFirst')}</Notice> : <Loaded program={program} waits={waits} />;
}

function Loaded({ program, waits }: { program: Program; waits: boolean }) {
  const { data, error, refetch } = useProgramButtons(program.code);
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState(false);
  if (!data) return error ? <PageFailure error={error} onRetry={() => void refetch()} /> : <Loading />;
  return (
    <ButtonsForm key={round} program={program} loaded={data.data} waits={waits} saved={saved} onSaved={() => { setSaved(true); setRound(round + 1); }}
        onReload={() => void refetch().then(({ isSuccess }) => { if (isSuccess) { setSaved(false); setRound(round + 1); } })} />
  );
}

type FormProps = { program: Program; loaded: ProgramButtons; waits: boolean; /** Says so until something is changed again. */ saved: boolean; onSaved: () => void; onReload: () => void };

/** Only so that the parts of the form can name its type. */
const useButtonsForm = (start: Settings, submit: (settings: Settings) => Promise<void>) => useAppForm({ defaultValues: start, onSubmit: ({ value }) => submit(value) });
export type ButtonsFormApi = ReturnType<typeof useButtonsForm>;

function ButtonsForm({ program, loaded, waits, saved, onSaved, onReload }: FormProps) {
  const t = useTranslations('programButtons');
  const programsText = useTranslations('programs');
  const common = useTranslations('common');
  const errors = useTranslations('fieldErrors');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [data] = useState(loaded);
  const others = (usePrograms().data?.data ?? []).filter(({ code }) => code !== program.code);
  const save = useSaveProgramButtons(program.code);
  /** The one whose values are open instead of the list. */
  const [at, open] = useState<number | null>(null);
  /** After the first try to save, what is wrong is shown, and goes as soon as it is corrected. */
  const [tried, setTried] = useState(false);
  const [asking, setAsking] = useState(false);
  const form = useButtonsForm({ controls: data.controls, groups: data.groups, buttons: data.buttons.map(({ values }) => values) }, async (value) => {
    const { controls, groups, buttons } = tidy(value);
    try {
      await save.mutateAsync({ version: data.version, controls: program.own ? controls : null, groups, buttons });
      onSaved();
    } catch { /* shown above the buttons and at the fields */ }
  });
  const wrongNow = (value: Settings) => problemsOf(program.own ? value : { ...value, controls: [] }, others);
  /** What the backend refused names places in the list, so it is forgotten when these change. */
  const change = (fields: Partial<Settings>) => {
    save.reset();
    for (const key of Object.keys(fields) as (keyof Settings)[]) form.setFieldValue(key, fields[key]!);
  };
  const add = () => {
    const { controls, buttons } = form.state.values;
    // Every button needs the right that opens the screen, and it gives them all the first word of their codes.
    change({ buttons: [...buttons, newButton(data.places[0]!)], ...(controls.length === 0 && { controls: [nextControl([], program.code, programsText('openName'))] }) });
    open(buttons.length);
  };
  return (
    <form.AppForm>
      <form.Subscribe selector={(state) => state.values}>
        {(values) => {
          const wrong = tried ? wrongNow(values) : {};
          const names = Object.keys(wrong);
          // The fields show what is wrong with them in the way of an answer of the backend, because most of them are not on the page when it is checked.
          const refusal = names.length > 0
            ? new ApiFailure({ code: 'invalid', status: 422, title: '', detail: '', message: '', fields: names.map((name) => ({ name, code: wrong[name]!, message: errors(wrong[name] as 'invalid') })) } as unknown as ApiFailure['error'])
            : save.error;
          const refused = refusal instanceof ApiFailure ? refusal.error.fields : [];
          const isWrong = (field: string) => refused.some(({ name }) => name === field || name.startsWith(`${field}.`));
          const body: ReactNode = at !== null && values.buttons[at] ? (
            <ButtonEditor form={form} data={data} at={at} values={values} change={change} refused={(name) => refused.find((one) => one.name === name)?.message} onBack={() => open(null)} />
          ) : (
            <>
              {data.places.length === 0 ? <Notice tone="info">{t('noPage')}</Notice> : <p className="text-muted-foreground">{t('text')}</p>}
              <ButtonList data={data} values={values} isWrong={isWrong} onOpen={open} onChange={(buttons) => change({ buttons })} />
              {/* A button of the page is a right of the product too, but it stands above already. */}
              <RightsOfScreen form={form} program={program} controls={program.own ? values.controls : values.controls.filter(({ code }) => !data.buttons.some((button) => button.code === code))} wrong={refused.find(({ name }) => name === 'controls')?.message} change={change} />
            </>
          );
          return (
            <form.Frame refusal={refusal} className="grid gap-4">
              {saved && <form.Subscribe selector={(state) => state.isDefaultValue}>{(same) => same && <Notice tone="success">{common('saved')}</Notice>}</form.Subscribe>}
              {waits && <Notice tone="warning">{t('tableWaits')}</Notice>}
              {save.isError && names.length === 0 && <SaveFailure error={save.error} onReload={onReload} />}
              {names.length > 0 && <Notice tone="error">{t('wrong')}</Notice>}
              {/* Always here, so that a save checks the buttons that are not open too. */}
              <form.Field name="buttons" validators={{ onSubmit: ({ fieldApi }) => { setTried(true); return Object.keys(wrongNow(fieldApi.form.state.values)).length > 0 ? 'invalid' : undefined; } }}>{() => null}</form.Field>
              <form.Fields canWrite className="grid gap-4">{body}</form.Fields>
              <PanelButtons>
                {at === null && data.places.length > 0 && <Button variant="outline" data-testid="action-add-button" onClick={add}>{common('new')}</Button>}
                <form.Subscribe selector={(state) => !state.isDefaultValue}>
                  {(changed) => (
                    <>
                      <Button variant="outline" data-testid="action-discard-buttons" disabled={!changed} onClick={() => setAsking(true)}>{t('discard')}</Button>
                      <form.SubmitButton data-testid="action-save-buttons" disabled={!changed || waits}>{common('save')}</form.SubmitButton>
                    </>
                  )}
                </form.Subscribe>
              </PanelButtons>
            </form.Frame>
          );
        }}
      </form.Subscribe>
      <ConfirmDialog open={asking} title={common('discardTitle')} text={common('leaveText')} action={t('discard')} onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); setTried(false); open(null); save.reset(); form.reset(); }} />
    </form.AppForm>
  );
}
