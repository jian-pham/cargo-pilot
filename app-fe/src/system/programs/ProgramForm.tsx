'use client';
import { PlusIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { NAME_LENGTH, tidyNames } from '@/common/menu/names';
import type { MenuNode } from '@/common/menu/types';
import { Button } from '@/common/ui/button';
import { FieldError } from '@/common/ui/field';
import { useAddProgram, useSaveProgram } from './hooks';
import { lacksRead, nextButton, wrongButtonCode, wrongProgramCode } from './new-program';
import type { NewProgram, Program } from './types';

type Props = {
  /** The one that is changed. Without it one is added. */
  record?: Program;
  /** What it starts with. */
  start: NewProgram;
  programs: Program[]; nodes: MenuNode[];
  onSaved: (code: string) => void; onReload: () => void; onCancel?: () => void;
};

/** A program that the system administrator adds, with its buttons. */
export function ProgramForm({ record, start, programs, nodes, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('programs');
  const common = useTranslations('common');
  const system = useTranslations('system');
  const errors = useTranslations('fieldErrors');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [{ version, values }] = useState({ version: record?.version ?? null, values: { code: start.code, name: start.name, names: start.names, controls: start.controls } });
  const add = useAddProgram();
  const change = useSaveProgram();
  const save = record ? change : add;
  const others = programs.filter(({ code }) => code !== record?.code);
  const form = useAppForm({
    defaultValues: values,
    onSubmit: async ({ value: { code, name, names, controls } }) => {
      const typed = { code, name: name.trim(), names: tidyNames(names), controls: controls.map((one) => ({ code: one.code, name: one.name.trim(), names: tidyNames(one.names) })) };
      try {
        await (record ? change.mutateAsync({ ...typed, version }) : add.mutateAsync(typed));
        onSaved(code);
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={save.error} className="grid gap-4">
        <form.Fields canWrite className="grid gap-4">
          <form.AppField name="code" validators={{ onSubmit: ({ value }) => (record ? undefined : wrongProgramCode(value, programs, nodes)) }}>
            {(field) => <field.TextInput label={system('code')} maxLength={15} upperCase autoComplete="off" disabled={!!record} />}
          </form.AppField>
          {!record && <p className="-mt-2 text-xs text-muted-foreground">{t('codeText')}</p>}
          <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={common('mainName')} maxLength={NAME_LENGTH} autoComplete="off" />}</form.AppField>
          <form.AppField name="names">{(field) => <field.NamesInput label={common('otherNames')} />}</form.AppField>
          <form.Field name="controls" mode="array" validators={{ onSubmit: ({ value }) => (lacksRead(value) ? 'buttonRead' : undefined) }}>
            {(list) => (
              <section className="grid gap-3" data-testid="program-controls">
                <h3 className="font-medium">{t('controls')}</h3>
                <p className="-mt-2 text-xs text-muted-foreground">{t('controlsText')}</p>
                {list.state.value.map((_, i) => (
                  // A row has nothing that stays the same but its place.
                  <div key={i} className="grid grid-cols-2 items-start gap-3 rounded-md border border-border p-3">
                    <form.AppField name={`controls[${i}].code`} validators={{ onSubmit: ({ fieldApi }) => wrongButtonCode(fieldApi.form.getFieldValue('controls'), i, others) }}>
                      {(field) => <field.TextInput label={system('code')} maxLength={60} autoComplete="off" />}
                    </form.AppField>
                    <div className="flex items-start gap-2">
                      <form.AppField name={`controls[${i}].name`} validators={{ onSubmit: required }}>{(field) => <field.TextInput label={common('mainName')} maxLength={NAME_LENGTH} autoComplete="off" className="
                        min-w-0 flex-1
                      " />}</form.AppField>
                      <Button variant="ghost" size="icon-sm" data-testid={`action-remove-control-${i}`} aria-label={t('removeControl')} title={t('removeControl')} onClick={() => { save.reset(); list.removeValue(i); }}><XIcon aria-hidden /></Button>
                    </div>
                    <form.AppField name={`controls[${i}].names`}>{(field) => <field.NamesInput label={common('otherNames')} className="
                      col-span-2
                    " />}</form.AppField>
                  </div>
                ))}
                {list.state.meta.errors.some((error) => error === 'buttonRead') && <FieldError>{errors('buttonRead')}</FieldError>}
                <Button variant="outline" size="sm" className="justify-self-start" data-testid="action-add-control"
                  onClick={() => { save.reset(); list.pushValue(nextButton(list.state.value, form.getFieldValue('code'), t('openName'))); }}><PlusIcon aria-hidden />{t('addControl')}</Button>
              </section>
            )}
          </form.Field>
        </form.Fields>
        {!record && <Notice tone="info">{t('needsPackage')}</Notice>}
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
