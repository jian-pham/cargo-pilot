'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { useAppForm } from '@/common/form';
import { LogicHelp } from '@/common/logic/LogicFacts';
import { choiceText, type LogicOption } from '@/common/logic/types';
import { useChangeLogic } from '../hooks';
import { fieldOf, isNumber, logicRefusal, PRODUCT, toChosen, toForm } from '../logic-values';
import type { TenantLogic } from '../types';

type Props = { logic: TenantLogic; onSaved: () => void; onReload: () => void; onCancel: () => void };

export function LogicForm({ logic, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('logicOptions');
  const [start] = useState(logic);
  const change = useChangeLogic(start);
  const { options } = start;
  const form = useAppForm({
    defaultValues: toForm(options),
    onSubmit: async ({ value }) => {
      try {
        await change.mutateAsync(toChosen(options, value));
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
      <form.Frame refusal={logicRefusal(change.error)} className="grid gap-4" data-testid="form-logic">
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
