'use client';
import { useTranslations } from 'next-intl';
import { BUTTON_ICONS } from '@/common/buttons/icons';
import { OPEN_PROGRAM, PLACES, STYLES } from '@/common/buttons/types';
import { NAME_LENGTH } from '@/common/menu/names';
import { shownCode } from '@/common/navigation/address';
import { NO_ICON, placesFor } from '../button-settings';
import { useFunctionName } from '../button-texts';
import { usePrograms } from '../../hooks';
import type { ButtonPart } from '../useButtonsForm';
import { ButtonGroupInput } from './ButtonGroupInput';

type Props = ButtonPart & { isNew: boolean; /** The page brings the button, so what it does stays. */ ofPage: boolean };

/** What a button does, how it looks and where it stands. */
export function ButtonFields({ isNew, ofPage, ...part }: Props) {
  const t = useTranslations('programButtons');
  const functionName = useFunctionName();
  const programs = usePrograms().data?.data ?? [];
  const { form, data, at, values, put } = part;
  const button = values.buttons[at]!;
  const field = `buttons[${at}]` as const;
  const allowed = placesFor(button.function, data);
  const places = PLACES.filter((place) => allowed.includes(place) || place === button.place);
  const functions = [...new Set([...data.functions.map(({ name }) => name), OPEN_PROGRAM, button.function])];
  /** Goes to a place where the other function can stand. */
  const follow = (name: string) => {
    const to = placesFor(name, data);
    if (!to.includes(button.place) && to[0]) put({ function: name, place: to[0], group: '' });
  };
  return (
    <div className="grid items-start gap-4 @md:grid-cols-2">
      <form.AppField name={`${field}.id`}>{(input) => <input.TextInput label={t('id')} maxLength={30} autoComplete="off" disabled={!isNew} />}</form.AppField>
      <form.AppField name={`${field}.function`} listeners={{ onChange: ({ value }) => follow(value) }}>
        {(input) => <input.SelectInput label={t('function')} disabled={ofPage} options={functions.map((name) => ({ value: name, label: functionName(name) }))} />}
      </form.AppField>
      {button.function === OPEN_PROGRAM && (
        <form.AppField name={`${field}.target`}>
          {(input) => <input.ComboInput label={t('target')} className="@md:col-span-2" options={programs.filter(({ reserved }) => !reserved).map((program) => ({ value: program.code, label: `${program.name} (${shownCode(program)})` }))} />}
        </form.AppField>
      )}
      <form.AppField name={`${field}.name`}>{(input) => <input.TextInput label={t('label')} className="@md:col-span-2" maxLength={NAME_LENGTH} autoComplete="off" />}</form.AppField>
      <form.AppField name={`${field}.names`}>{(input) => <input.NamesInput label={t('otherLabels')} className="@md:col-span-2" />}</form.AppField>
      <form.AppField name={`${field}.icon`}>
        {(input) => <input.SelectInput label={t('icon')} options={[NO_ICON, ...Object.keys(BUTTON_ICONS)].map((name) => ({ value: name, label: t(`icons.${name as 'none'}`) }))} />}
      </form.AppField>
      <form.AppField name={`${field}.style`}>{(input) => <input.SelectInput label={t('style')} options={STYLES.map((style) => ({ value: style, label: t(`styles.${style}`) }))} />}</form.AppField>
      <form.AppField name={`${field}.place`} listeners={{ onChange: () => { if (button.group) form.setFieldValue(`${field}.group`, ''); } }}>
        {(input) => <input.SelectInput label={t('place')} options={places.map((place) => ({ value: place, label: t(`places.${place}`) }))} />}
      </form.AppField>
      <ButtonGroupInput {...part} />
    </div>
  );
}
