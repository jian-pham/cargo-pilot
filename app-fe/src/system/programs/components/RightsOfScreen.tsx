'use client';
import { PlusIcon, XIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { NAME_LENGTH, nameIn } from '@/common/menu/names';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import type { Settings } from '../button-settings';
import type { ButtonsFormApi } from './ButtonsTab';
import { nextControl } from '../new-program';
import type { Control, Program } from '../types';

type Props = { form: ButtonsFormApi; program: Program; controls: Control[]; wrong?: string; change: (fields: Partial<Settings>) => void };

/** What a role can be given besides the buttons, such as opening the screen. The product brings its own, and only those of an added program are entered. */
export function RightsOfScreen({ form, program, controls, wrong, change }: Props) {
  const t = useTranslations('programButtons');
  const programs = useTranslations('programs');
  const common = useTranslations('common');
  const system = useTranslations('system');
  const locale = useLocale();
  return (
    <section data-testid="rights-of-screen" aria-label={t('rights')} className="grid gap-2 border-t border-border pt-4">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase">{t('rights')}</h3>
      <p className="text-muted-foreground">{t(program.own ? 'rightsText' : 'rightsOfProduct')}</p>
      {!program.own && <ul>{controls.map((control) => <li key={control.code}>{nameIn(control, locale)} <span className="
        font-mono text-xs text-muted-foreground
      ">{control.code}</span></li>)}</ul>}
      {program.own && controls.map((_, i) => (
        // A row has nothing that stays the same but its place.
        <div key={i} className="grid items-start gap-3 rounded-md border border-border p-3 @md:grid-cols-2">
          <form.AppField name={`controls[${i}].code`}>{(field) => <field.TextInput label={system('code')} maxLength={60} autoComplete="off" />}</form.AppField>
          <div className="flex items-start gap-2">
            <form.AppField name={`controls[${i}].name`}>{(field) => <field.TextInput label={common('mainName')} maxLength={NAME_LENGTH} autoComplete="off" className="
              min-w-0 flex-1
            " />}</form.AppField>
            <Button variant="ghost" size="icon-sm" data-testid={`action-remove-control-${i}`} aria-label={t('removeRight')} title={t('removeRight')}
              onClick={() => change({ controls: controls.filter((__, at) => at !== i) })}><XIcon aria-hidden /></Button>
          </div>
          <form.AppField name={`controls[${i}].names`}>{(field) => <field.NamesInput label={common('otherNames')} className="@md:col-span-2" />}</form.AppField>
        </div>
      ))}
      {wrong && <FieldError>{wrong}</FieldError>}
      {program.own && (
        <Button variant="outline" size="sm" className="justify-self-start" data-testid="action-add-control" onClick={() => change({ controls: [...controls, nextControl(controls, program.code, programs('openName'))] })}>
          <PlusIcon aria-hidden />{t('addRight')}
        </Button>
      )}
    </section>
  );
}
