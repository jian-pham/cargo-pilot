'use client';
import { useTranslations } from 'next-intl';
import { choiceText, type LogicOption } from './types';

/** What an option does, and which programs it reaches. */
export function LogicHelp({ option: { help, programs } }: { option: LogicOption }) {
  const t = useTranslations('logicOptions');
  return (
    <div className="grid gap-1 text-muted-foreground">
      <p>{help}</p>
      {programs.length > 0 && <p>{t('usedBy', { programs: programs.join(', ') })}</p>}
    </div>
  );
}

/** The options of a company with what counts now, to read. */
export function LogicFacts({ options }: { options: LogicOption[] }) {
  const t = useTranslations('logicOptions');
  return (
    <dl className="grid gap-4">
      {options.map((option) => (
        <div key={option.name} className="grid gap-1" data-testid={`logic-${option.name}`}>
          <dt className="font-medium">{option.label}</dt>
          <dd className="wrap-anywhere">{option.value === null ? t('default', { value: choiceText(option, option.initial) }) : choiceText(option, option.value)}</dd>
          <dd><LogicHelp option={option} /></dd>
        </div>
      ))}
    </dl>
  );
}
