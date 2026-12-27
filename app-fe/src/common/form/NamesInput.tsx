'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useLanguages } from '@/common/languages/hooks';
import { NAME_LENGTH } from '@/common/menu/names';
import { Input } from '@/common/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';
import { type Common, Labelled, useLabelled } from './labelled';

/**
 * The names in other languages (ADR 0028), one at a time as in the tables: a select of the language and the name in it. An empty name takes
 * its language away, and a name in a language that cannot be chosen is kept.
 */
export function NamesInput({ label, className, disabled, maxLength = NAME_LENGTH }: Common & { maxLength?: number }) {
  const { field, error, control } = useLabelled<Record<string, string>>();
  const common = useTranslations('common');
  const languages = useLanguages();
  const names = field.state.value;
  // The first language is usually that of the main name, so without any other name the next one is the one to write.
  const [chosen, choose] = useState(() => (languages.find(({ code }) => names[code]) ?? languages[1] ?? languages[0])?.code ?? '');
  const change = (typed: string) => field.handleChange(typed ? { ...names, [chosen]: typed } : Object.fromEntries(Object.entries(names).filter(([code]) => code !== chosen)));
  return (
    <Labelled label={label} className={className} error={error} id={control.id}>
      <div className="flex gap-2">
        <Select items={languages.map(({ code, name }) => ({ value: code, label: name }))} value={chosen} disabled={disabled} onValueChange={(code) => { if (code) choose(code); }}>
          <SelectTrigger aria-label={common('language')} data-testid={`${control['data-testid']}-language`} className="w-36 shrink-0"><SelectValue /></SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {languages.map(({ code, name }) => <SelectItem key={code} value={code}>{name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input {...control} name={field.name} value={names[chosen] ?? ''} maxLength={maxLength} disabled={disabled} autoComplete="off" onBlur={field.handleBlur} onChange={(e) => change(e.target.value)} />
      </div>
    </Labelled>
  );
}
