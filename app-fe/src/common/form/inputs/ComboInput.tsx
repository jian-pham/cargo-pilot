'use client';
import { useTranslations } from 'next-intl';
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/common/ui/combobox';
import { type Common, Labelled, type Option, useLabelled } from '../labelled';

type ComboProps = Common & {
  options: Option[];
  /** Give it when the backend searches: `options` are then its answer, shown as they are. */
  onSearch?: (text: string) => void;
  /** The chosen entry when `options` may not hold it, such as the partner of a saved record. */
  selected?: Option;
};

/** A list to search by typing. Accents may be left out. */
export function ComboInput({ label, className, disabled, options, onSearch, selected }: ComboProps) {
  const { field, error, control } = useLabelled<string>();
  const t = useTranslations('common');
  const { value } = field.state;
  const current = value ? (options.find((option) => option.value === value) ?? (selected?.value === value ? selected : { value, label: value })) : null;
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <Combobox items={options} value={current} disabled={disabled} isItemEqualToValue={(a: Option, b: Option) => a.value === b.value}
        filter={onSearch ? null : undefined} onInputValueChange={(text, { reason }) => { if (reason === 'input-change') onSearch?.(text); }}
        onValueChange={(option: Option | null) => field.handleChange(option?.value ?? '')}>
        <ComboboxInput {...control} disabled={disabled} showClear={!!value && !disabled} placeholder={t('choose')} onBlur={field.handleBlur} />
        <ComboboxContent>
          <ComboboxEmpty>{t('nothingFound')}</ComboboxEmpty>
          <ComboboxList>{(option: Option) => <ComboboxItem key={option.value} value={option}>{option.label}</ComboboxItem>}</ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Labelled>
  );
}
