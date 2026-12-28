'use client';
import { useTranslations } from 'next-intl';
import { type ComponentProps, useState } from 'react';
import { useLanguages } from '@/common/languages/hooks';
import { Input } from '@/common/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';

type Props = Omit<ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  /** By the code of the language. One in a language that cannot be chosen is kept. */
  names: Record<string, string>;
  onChange: (names: Record<string, string>) => void;
  /** The language to begin with. */
  first: string;
  /** What stands in the empty box of a language. */
  instead?: Record<string, string>;
  'data-testid': string;
};

/** Names in several languages, one at a time as in the tables: a select of the language and the name in it. An empty name takes its language away. */
export function NamesBox({ names, onChange, first, instead, disabled, ...control }: Props) {
  const t = useTranslations('common');
  const languages = useLanguages();
  const [chosen, choose] = useState(first);
  const change = (typed: string) => onChange(typed ? { ...names, [chosen]: typed } : Object.fromEntries(Object.entries(names).filter(([code]) => code !== chosen)));
  return (
    <div className="flex gap-2">
      <Select items={languages.map(({ code, name }) => ({ value: code, label: name }))} value={chosen} disabled={disabled} onValueChange={(code) => { if (code) choose(code); }}>
        <SelectTrigger aria-label={t('language')} data-testid={`${control['data-testid']}-language`} className="w-36 shrink-0"><SelectValue /></SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {languages.map(({ code, name }) => <SelectItem key={code} value={code}>{name}</SelectItem>)}
        </SelectContent>
      </Select>
      <Input {...control} value={names[chosen] ?? ''} placeholder={instead?.[chosen]} disabled={disabled} autoComplete="off" onChange={(e) => change(e.target.value)} />
    </div>
  );
}
