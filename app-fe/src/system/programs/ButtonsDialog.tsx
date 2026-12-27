'use client';
import { PlusIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { NAME_LENGTH } from '@/common/menu/names';
import { Button } from '@/common/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/common/ui/dialog';
import { FieldError } from '@/common/ui/field';
import { lacksRead, nextButton, tidyControls, wrongButtonCode } from './new-program';
import type { Control, Program } from './types';

type FormProps = {
  /** As the table has it now, with what was typed. */
  program: Pick<Program, 'code' | 'name' | 'controls'>;
  /** Every other program: a code belongs to one only. */
  others: Program[];
  onDone: (controls: Control[]) => void; onCancel: () => void;
};

/** The buttons of a program that was added, in a window over the table. "Done" puts them into the table, and its Save saves them. */
export function ButtonsDialog({ open, ...form }: FormProps & { open: boolean }) {
  const t = useTranslations('programs');
  const { program, onCancel } = form;
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onCancel(); }}>
      <DialogContent data-testid="program-buttons" className="max-h-[85%] overflow-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('buttonsOf', { name: program.name || program.code })}</DialogTitle>
          <DialogDescription>{t('controlsText')}</DialogDescription>
        </DialogHeader>
        <ButtonsForm {...form} />
      </DialogContent>
    </Dialog>
  );
}

function ButtonsForm({ program, others, onDone, onCancel }: FormProps) {
  const t = useTranslations('programs');
  const common = useTranslations('common');
  const system = useTranslations('system');
  const errors = useTranslations('fieldErrors');
  const form = useAppForm({
    defaultValues: { controls: program.controls },
    onSubmit: ({ value: { controls } }) => onDone(tidyControls(controls)),
  });
  return (
    <form.AppForm>
      {/* Nothing is saved here, so nothing is asked. */}
      <form.Frame confirm={false} className="grid gap-4">
        <form.Fields canWrite>
          <form.Field name="controls" mode="array" validators={{ onSubmit: ({ value }) => (lacksRead(value) ? 'buttonRead' : undefined) }}>
            {(list) => (
              <div className="grid gap-3">
                {list.state.value.length === 0 && <p className="text-muted-foreground">{t('noButtons')}</p>}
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
                      <Button variant="ghost" size="icon-sm" data-testid={`action-remove-control-${i}`} aria-label={t('removeControl')} title={t('removeControl')} onClick={() => list.removeValue(i)}><XIcon aria-hidden /></Button>
                    </div>
                    <form.AppField name={`controls[${i}].names`}>{(field) => <field.NamesInput label={common('otherNames')} className="
                      col-span-2
                    " />}</form.AppField>
                  </div>
                ))}
                {list.state.meta.errors.some((error) => error === 'buttonRead') && <FieldError>{errors('buttonRead')}</FieldError>}
                <Button variant="outline" size="sm" className="justify-self-start" data-testid="action-add-control"
                  onClick={() => list.pushValue(nextButton(list.state.value, program.code, t('openName')))}><PlusIcon aria-hidden />{t('addControl')}</Button>
              </div>
            )}
          </form.Field>
        </form.Fields>
        <DialogFooter>
          <Button variant="outline" data-testid="action-cancel" onClick={onCancel}>{common('cancel')}</Button>
          <form.SubmitButton data-testid="action-buttons-done">{t('done')}</form.SubmitButton>
        </DialogFooter>
      </form.Frame>
    </form.AppForm>
  );
}
