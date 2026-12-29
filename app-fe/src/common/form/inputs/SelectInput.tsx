'use client';
import { useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { type Common, Labelled, type Option, useLabelled } from '../labelled';

/** For a short list that is known, such as a status. A long one is a ComboInput. */
export function SelectInput({ label, className, disabled, options }: Common & { options: Option[] }) {
  const { field, error, control } = useLabelled<string>();
  const choose = useTranslations('common')('choose');
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Select items={options} value={field.state.value || null} disabled={disabled} onValueChange={(value) => field.handleChange(value ?? '')}>
        <SelectTrigger {...control} className="w-full" onBlur={field.handleBlur}><SelectValue placeholder={choose} /></SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </Labelled>
  );
}
