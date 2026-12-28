'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ApiFailure } from '@/common/api/http';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { LogicHelp } from '@/common/logic/LogicFacts';
import { choiceText, type LogicOption } from '@/common/logic/types';
import { useChangeLogic } from '../hooks';
import type { TenantLogic } from '../types';

/** The entry of a list that follows the product. An empty value would show as nothing chosen. */
const PRODUCT = '-';
/** A dot in the name of a field would be a field within another. */
const fieldOf = (name: string) => name.replaceAll('.', '_');
const isNumber = ({ choices }: LogicOption) => choices.length === 0;

/** The backend refuses `values.bill.vat`, which is `bill_vat` here. */
function refusalOf(error: unknown) {
  if (!(error instanceof ApiFailure)) return error;
  const fields = error.error.fields.map((field) => ({ ...field, name: fieldOf(field.name.replace(/^values\./, '')) }));
  return new ApiFailure({ ...error.error, fields }, error.traceId);
}

type Props = { logic: TenantLogic; onSaved: () => void; onReload: () => void; onCancel: () => void };

export function LogicForm({ logic, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('logicOptions');
  const [start] = useState(logic);
  const change = useChangeLogic(start);
  const { options } = start;
  const form = useAppForm({
    defaultValues: Object.fromEntries(options.map((option) => [fieldOf(option.name), option.value ?? (isNumber(option) ? '' : PRODUCT)])) as Record<string, string>,
    onSubmit: async ({ value }) => {
      const chosen = options.map(({ name }) => [name, value[fieldOf(name)]!.trim()] as const).filter(([, one]) => one !== '' && one !== PRODUCT);
      try {
        await change.mutateAsync(Object.fromEntries(chosen));
        onSaved();
      } catch { /* shown below the fields */ }
    },
  });
  const entriesOf = (option: LogicOption) => [
    { value: PRODUCT, label: t('default', { value: choiceText(option, option.initial) }) }, ...option.choices,
    // Stored by another version. It stays until somebody chooses something else, and is refused until then.
    ...(option.value !== null && !option.choices.some(({ value }) => value === option.value) ? [{ value: option.value, label: option.value }] : []),
  ];
  return (
    <form.AppForm>
      <form.Frame refusal={refusalOf(change.error)} className="grid gap-4" data-testid="form-logic">
        <form.Fields canWrite className="grid gap-6">
          {options.map((option) => (
            <div key={option.name} className="grid gap-2">
              <form.AppField name={fieldOf(option.name)}>
                {(field) => (isNumber(option)
                  ? <field.TextInput label={option.label} inputMode="numeric" autoComplete="off" maxLength={20} />
                  : <field.SelectInput label={option.label} options={entriesOf(option)} />)}
              </form.AppField>
              {isNumber(option) && <p className="text-muted-foreground">{t('numberDefault', { value: option.initial })}</p>}
              <LogicHelp option={option} />
            </div>
          ))}
        </form.Fields>
        {change.isError && <SaveFailure error={change.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
