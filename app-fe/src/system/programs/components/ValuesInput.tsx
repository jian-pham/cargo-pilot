'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Labelled, useLabelled } from '@/common/form/labelled';
import { NAME_LENGTH } from '@/common/menu/names';
import { Input } from '@/common/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';

/** What a field is compared with: one of a fixed list, a text, or several texts with commas between them. */
export function ValuesInput({ label, several, fixed }: { label: string; several: boolean; fixed: { value: string; label: string }[] }) {
  const { field, error, control } = useLabelled<string[]>();
  const choose = useTranslations('common')('choose');
  // The commas are typed too, so the box keeps its own text.
  const [text, setText] = useState(field.state.value.join(', '));
  if (fixed.length > 0) {
    return (
      <Labelled label={label} error={error} id={control.id}>
        <Select items={fixed} value={field.state.value[0] ?? null} onValueChange={(value) => field.handleChange(value ? [value] : [])}>
          <SelectTrigger {...control} className="w-full"><SelectValue placeholder={choose} /></SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>{fixed.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
        </Select>
      </Labelled>
    );
  }
  const take = (typed: string) => {
    setText(typed);
    field.handleChange((several ? typed.split(',') : [typed]).map((one) => one.trim()).filter(Boolean));
  };
  return <Labelled label={label} error={error} id={control.id}><Input {...control} value={text} maxLength={several ? 1000 : NAME_LENGTH} autoComplete="off" onChange={(e) => take(e.target.value)} /></Labelled>;
}
