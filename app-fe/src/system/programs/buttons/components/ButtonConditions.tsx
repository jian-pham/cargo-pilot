'use client';
import { useTranslations } from 'next-intl';
import { COMPARISONS } from '@/common/buttons/types';
import { NAME_LENGTH } from '@/common/menu/names';
import type { ButtonPart } from '../useButtonsForm';
import { ConditionsInput } from '../../components/ConditionsInput';

/** When a button can be used, and what is seen of it otherwise. */
export function ButtonConditions({ form, data, at, values, put, refused }: ButtonPart) {
  const t = useTranslations('programButtons');
  const button = values.buttons[at]!;
  const field = `buttons[${at}]` as const;
  return (
    <>
      <ConditionsInput legend={t('conditions')} fields={data.fields} comparisons={COMPARISONS} conditions={button.conditions}
        wrong={refused(`${field}.conditions`)} wrongAt={(i) => refused(`${field}.conditions[${i}]`)}
        inForm={(i, box) => <form.AppField name={`${field}.conditions[${i}].values`}>{() => box}</form.AppField>} onChange={(conditions) => put({ conditions })} />
      {button.conditions.length > 0 && (
        <div className="grid items-start gap-4 @md:grid-cols-2">
          <form.AppField name={`${field}.otherwise`}>
            {(input) => <input.RadioInput label={t('otherwise')} className="@md:col-span-2" options={(['GREY', 'HIDDEN'] as const).map((one) => ({ value: one, label: t(`otherwises.${one}`) }))} />}
          </form.AppField>
          {button.otherwise === 'GREY' && (
            <>
              <form.AppField name={`${field}.reason`}>{(input) => <input.TextInput label={t('reason')} className="@md:col-span-2" maxLength={NAME_LENGTH} autoComplete="off" />}</form.AppField>
              <form.AppField name={`${field}.reasons`}>{(input) => <input.NamesInput label={t('otherReasons')} className="@md:col-span-2" />}</form.AppField>
            </>
          )}
        </div>
      )}
    </>
  );
}
