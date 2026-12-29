'use client';
import { useTranslations } from 'next-intl';
import { type ComponentType, type ReactNode, useEffect } from 'react';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import { type Setup, useSetup } from '@/common/settings/setup';
import { Button } from '@/common/ui/button';
import { useFieldContext } from '../context';

/** Around every kind of field. It draws the field alone, unless the company sets up the form: then the field rests, and a button over it chooses it. */
export const inSetup = <P extends { label: string }>(Input: ComponentType<P>) => function InSetup(props: P) {
  const setup = useSetup();
  const field = <Input {...props} />;
  return setup ? <SetupTarget setup={setup} label={props.label}>{field}</SetupTarget> : field;
};

function SetupTarget({ setup: { addField, canChoose, choose, chosen, values }, label, children }: { setup: Setup; label: string; children: ReactNode }) {
  const t = useTranslations('common');
  const { name } = useFieldContext<unknown>();
  useEffect(() => addField(name), [addField, name]);
  const use = values[`field.${name}.use`];
  return (
    <div className="relative">
      <div inert>{children}</div>
      {(use === 'required' || use === 'hidden') && <div className="absolute top-0 right-0"><StatusLabel tone={use === 'required' ? 'info' : 'warning'}>{t(use)}</StatusLabel></div>}
      {canChoose(name) && (
        <Button type="button" variant="ghost" data-testid={`setup-field-${name}`} aria-label={t('setUpField', { name: label })} aria-pressed={chosen === name} onClick={() => choose(name)}
          className="
            absolute -inset-1.5 h-auto border border-transparent
            hover:border-primary hover:bg-primary/5
            aria-pressed:border-primary aria-pressed:bg-primary/10
          " />
      )}
    </div>
  );
}
