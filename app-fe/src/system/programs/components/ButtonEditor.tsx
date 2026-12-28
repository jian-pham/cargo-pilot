'use client';
import { ArrowLeftIcon, PlusIcon, RotateCcwIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { BUTTON_ICONS } from '@/common/buttons/icons';
import { COMPARISONS, OPEN_PROGRAM, PLACES, STYLES } from '@/common/buttons/types';
import { Notice } from '@/common/components/Notice';
import { NAME_LENGTH } from '@/common/menu/names';
import { shownCode } from '@/common/navigation/address';
import { Button } from '@/common/ui/button';
import { FieldError, FieldLegend, FieldSet } from '@/common/ui/field';
import { type ButtonValues, isChanged, newGroup, NO_ICON, placesFor, type ProgramButtons, type Settings } from '../button-settings';
import { useFunctionName } from '../button-texts';
import type { ButtonsFormApi } from './ButtonsTab';
import { Chosen, ConditionLine } from './ConditionLine';
import { usePrograms } from '../hooks';

const NEW_GROUP = '#new';
const NO_GROUP = '#none';

type Props = {
  form: ButtonsFormApi; data: ProgramButtons; at: number; values: Settings; change: (fields: Partial<Settings>) => void;
  /** What is wrong with that field, for what has no box of its own. */
  refused: (name: string) => string | undefined; onBack: () => void;
};

/** All values of one button. Nothing is saved by going back to the list. */
export function ButtonEditor({ form, data, at, values: { groups, buttons }, change, refused, onBack }: Props) {
  const t = useTranslations('programButtons');
  const common = useTranslations('common');
  const functionName = useFunctionName();
  const programs = usePrograms().data?.data ?? [];
  const button = buttons[at]!;
  const field = `buttons[${at}]` as const;
  // One that was typed now may have the id of one that is saved, so its place counts too.
  const saved = data.buttons.find(({ values }) => values.id === button.id && buttons.findIndex(({ id }) => id === values.id) === at);
  const [isNew] = useState(!saved);
  const standard = isNew ? null : saved?.standard;
  const put = (fields: Partial<ButtonValues>, more: Partial<Settings> = {}) => change({ buttons: buttons.map((one, i) => (i === at ? { ...one, ...fields } : one)), ...more });
  const allowed = placesFor(button.function, data);
  const places = PLACES.filter((place) => allowed.includes(place) || place === button.place);
  const functions = [...data.functions.map(({ name }) => name), OPEN_PROGRAM];
  const group = groups.findIndex(({ id }) => id === button.group);
  /** A group stands in one place. One without another button can go anywhere. */
  const fitting = groups.filter(({ id }) => id === button.group || buttons.every((one, i) => i === at || one.group !== id || one.place === button.place));
  return (
    <div data-testid="button-editor" className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" data-testid="action-all-buttons" onClick={onBack}><ArrowLeftIcon aria-hidden />{t('all')}</Button>
        <span className="min-w-0 flex-1 truncate font-medium">{button.name}</span>
        {isChanged(button, standard) && <Button variant="outline" size="sm" data-testid="action-to-standard" onClick={() => put(standard!)}><RotateCcwIcon aria-hidden />{t('toStandard')}</Button>}
        {!standard && <Button variant="outline" size="sm" data-testid="action-delete-button" onClick={() => { onBack(); change({ buttons: buttons.filter((_, i) => i !== at) }); }}><Trash2Icon aria-hidden />{common('delete')}</Button>}
      </div>
      {saved?.missing && <Notice tone="warning">{t('missingText')}</Notice>}
      <div className="grid items-start gap-4 @md:grid-cols-2">
        <form.AppField name={`${field}.id`}>{(input) => <input.TextInput label={t('id')} maxLength={30} autoComplete="off" disabled={!isNew} />}</form.AppField>
        <form.AppField name={`${field}.function`} listeners={{ onChange: ({ value }) => { const to = placesFor(value, data); if (!to.includes(button.place) && to[0]) put({ function: value, place: to[0], group: '' }); } }}>
          {(input) => <input.SelectInput label={t('function')} disabled={!!standard} options={[...new Set([...functions, button.function])].map((name) => ({ value: name, label: functionName(name) }))} />}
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
        <Chosen label={t('group')} testId="field-group" value={button.group || NO_GROUP} error={refused(`${field}.group`)}
          options={[{ value: NO_GROUP, label: t('noGroup') }, ...fitting.map(({ id, name }) => ({ value: id, label: name || t('unnamed') })), { value: NEW_GROUP, label: t('newGroup') }]}
          onChange={(value) => {
            if (value !== NEW_GROUP) return put({ group: value === NO_GROUP ? '' : value });
            const made = newGroup(groups);
            put({ group: made.id }, { groups: [...groups, made] });
          }} />
      </div>
      {group >= 0 && (
        <FieldSet data-testid="group-of-button" className="grid items-start gap-4 rounded-md bg-sunken p-3 @md:grid-cols-2">
          <form.AppField name={`groups[${group}].name`}>{(input) => <input.TextInput label={t('groupName')} className="@md:col-span-2" maxLength={NAME_LENGTH} autoComplete="off" />}</form.AppField>
          <form.AppField name={`groups[${group}].names`}>{(input) => <input.NamesInput label={common('otherNames')} className="
            @md:col-span-2
          " />}</form.AppField>
          {button.place !== 'ROW' && <form.AppField name={`groups[${group}].menu`}>{(input) => <input.CheckInput label={t('asMenu')} className="
            @md:col-span-2
          " />}</form.AppField>}
        </FieldSet>
      )}
      <form.AppField name={`${field}.shown`}>{(input) => <input.CheckInput label={t('shown')} />}</form.AppField>
      {button.place === 'LIST' ? <p className="text-muted-foreground">{t('noConditions')}</p> : (
        <>
          <FieldSet data-testid="conditions" className="grid gap-3">
            <FieldLegend variant="label">{t('conditions')}</FieldLegend>
            {button.conditions.map((condition, i) => (
              <ConditionLine key={i} fields={data.fields} comparisons={COMPARISONS} i={i} condition={condition} wrong={refused(`${field}.conditions[${i}]`)}
                inForm={(box) => <form.AppField name={`${field}.conditions[${i}].values`}>{() => box}</form.AppField>}
                onChange={(next) => put({ conditions: next ? button.conditions.with(i, next) : button.conditions.filter((_, one) => one !== i) })} />
            ))}
            {refused(`${field}.conditions`) && <FieldError>{refused(`${field}.conditions`)}</FieldError>}
            <Button variant="outline" size="sm" className="justify-self-start" data-testid="action-add-condition" disabled={data.fields.length === 0 || button.conditions.length >= 10}
              onClick={() => put({ conditions: [...button.conditions, { field: data.fields[0]!.name, comparison: 'IS', values: [] }] })}><PlusIcon aria-hidden />{t('addCondition')}</Button>
          </FieldSet>
          {button.conditions.length > 0 && (
            <div className="grid items-start gap-4 @md:grid-cols-2">
              <form.AppField name={`${field}.otherwise`}>
                {(input) => <input.RadioInput label={t('otherwise')} className="@md:col-span-2" options={(['GREY', 'HIDDEN'] as const).map((one) => ({ value: one, label: t(`otherwises.${one}`) }))} />}
              </form.AppField>
              {button.otherwise === 'GREY' && (
                <>
                  <form.AppField name={`${field}.reason`}>{(input) => <input.TextInput label={t('reason')} className="@md:col-span-2" maxLength={NAME_LENGTH} autoComplete="off" />}</form.AppField>
                  <form.AppField name={`${field}.reasons`}>{(input) => <input.NamesInput label={t('otherReasons')} className="
                    @md:col-span-2
                  " />}</form.AppField>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
