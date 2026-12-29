'use client';
import { useTranslations } from 'next-intl';
import { NAME_LENGTH } from '@/common/menu/names';
import { FieldSet } from '@/common/ui/field';
import type { ButtonPart } from '../useButtonsForm';

/** The values of the group in which a button stands, if it stands in one. They count for all of its buttons. */
export function ButtonGroupFields({ form, at, values: { groups, buttons } }: ButtonPart) {
  const t = useTranslations('programButtons');
  const common = useTranslations('common');
  const button = buttons[at]!;
  const group = groups.findIndex(({ id }) => id === button.group);
  if (group < 0) return null;
  return (
    <FieldSet data-testid="group-of-button" className="grid items-start gap-4 rounded-md bg-sunken p-3 @md:grid-cols-2">
      <form.AppField name={`groups[${group}].name`}>{(input) => <input.TextInput label={t('groupName')} className="@md:col-span-2" maxLength={NAME_LENGTH} autoComplete="off" />}</form.AppField>
      <form.AppField name={`groups[${group}].names`}>{(input) => <input.NamesInput label={common('otherNames')} className="@md:col-span-2" />}</form.AppField>
      {button.place !== 'ROW' && <form.AppField name={`groups[${group}].menu`}>{(input) => <input.CheckInput label={t('asMenu')} className="
        @md:col-span-2
      " />}</form.AppField>}
    </FieldSet>
  );
}
