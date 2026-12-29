'use client';
import { useLanguages } from '@/common/languages/hooks';
import { NAME_LENGTH } from '@/common/menu/names';
import { type Common, Labelled, useLabelled } from '../labelled';
import { NamesBox } from '../NamesBox';

/** The names in other languages (ADR 0028). */
export function NamesInput({ label, className, disabled, maxLength = NAME_LENGTH }: Common & { maxLength?: number }) {
  const { field, error, control } = useLabelled<Record<string, string>>();
  const languages = useLanguages();
  const names = field.state.value;
  // The first language is usually that of the main name, so without any other name the next one is the one to write.
  const first = (languages.find(({ code }) => names[code]) ?? languages[1] ?? languages[0])?.code ?? '';
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <NamesBox {...control} name={field.name} names={names} first={first} maxLength={maxLength} disabled={disabled} onBlur={field.handleBlur} onChange={field.handleChange} />
    </Labelled>
  );
}
