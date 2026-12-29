'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useAppForm } from '@/common/form';
import { newButton, tidy } from './button-settings';
import { problemsOf } from './button-problems';
import { usePrograms, useSaveProgramButtons } from '../hooks';
import { refusalNow } from '../refusal';
import { nextControl } from '../rights';
import type { ButtonValues, Program, ProgramButtons, Settings } from '../types';

/** Only so that the parts of the form can name its type. */
const useSettingsForm = (start: Settings, submit: (settings: Settings) => Promise<void>) => useAppForm({ defaultValues: start, onSubmit: ({ value }) => submit(value) });
export type ButtonsFormApi = ReturnType<typeof useSettingsForm>;

/** What each part of the values of one button gets. */
export type ButtonPart = {
  form: ButtonsFormApi; data: ProgramButtons; /** The place of the button among all. */ at: number; values: Settings;
  /** Changes the button, and more of the settings with it. */
  put: (fields: Partial<ButtonValues>, more?: Partial<Settings>) => void;
  /** What is wrong with that field, for what has no box of its own. */
  refused: (name: string) => string | undefined;
};

/** The form of all buttons of a program: its values, what is wrong with them, and which button is open. */
export function useButtonsForm({ program, loaded, onSaved }: { program: Program; loaded: ProgramButtons; onSaved: () => void }) {
  const programsText = useTranslations('programs');
  const errors = useTranslations('fieldErrors');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [data] = useState(loaded);
  const others = (usePrograms().data?.data ?? []).filter(({ code }) => code !== program.code);
  const save = useSaveProgramButtons(program.code);
  /** The one whose values are open instead of the list. */
  const [at, open] = useState<number | null>(null);
  /** After the first try to save, what is wrong is shown, and goes as soon as it is corrected. */
  const [tried, setTried] = useState(false);
  const form = useSettingsForm({ controls: data.controls, groups: data.groups, buttons: data.buttons.map(({ values }) => values) }, async (value) => {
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
  return {
    form, data, save, at, open, change,
    add: () => {
      const { controls, buttons } = form.state.values;
      // Every button needs the right that opens the screen, and it gives them all the first word of their codes.
      change({ buttons: [...buttons, newButton(data.places[0]!)], ...(controls.length === 0 && { controls: [nextControl([], program.code, programsText('openName'))] }) });
      open(buttons.length);
    },
    /** The check before a save. From then on what is wrong is shown. */
    check: (value: Settings) => { setTried(true); return Object.keys(wrongNow(value)).length > 0 ? 'invalid' : undefined; },
    refusalOf: (value: Settings) => refusalNow(tried ? wrongNow(value) : {}, save.error, errors),
    startOver: () => { setTried(false); open(null); save.reset(); form.reset(); },
  };
}
