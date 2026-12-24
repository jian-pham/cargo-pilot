'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useAppForm } from '@/common/form';
import { between, required } from '@/common/form/validators';
import { useMenuChanges } from '@/common/menu/hooks';
import { NAMES_EXAMPLE, namesJson, namesText, readNames } from '@/common/menu/names';
import type { Place } from '@/common/menu/places';
import { placed } from '@/common/menu/tree';
import { systemApi } from '../session/client';
import { OffQuestion } from './OffQuestion';
import { useSaveProgram } from './hooks';
import type { Program } from './types';

type Props = { program: Program;
  /** Undefined while the menu is not known: the index can then not be changed. */
  place: Place | undefined; onSaved: () => void; onReload: () => void; onCancel: () => void };

export function ProgramForm({ program, place, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations('programs');
  const common = useTranslations('common');
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [start] = useState(program);
  const [from] = useState(place);
  const save = useSaveProgram();
  const { save: order } = useMenuChanges(systemApi);
  const failure = order.error ?? save.error;
  /** The question about turning it off. Saving waits for its answer. */
  const [question, setQuestion] = useState<{ answer: (yes: boolean) => void } | null>(null);
  const answer = (yes: boolean) => { setQuestion(null); question?.answer(yes); };
  const form = useAppForm({
    defaultValues: { name: start.name, names: namesText(start.names), index: from?.index ?? null as number | null, active: start.active },
    onSubmit: async ({ value }) => {
      if (start.active && !value.active && !(await new Promise<boolean>((resolve) => setQuestion({ answer: resolve })))) return;
      try {
        // The names come last: they give the entry of the menu a new version, which the order would then not know.
        if (from && value.index !== null && value.index !== from.index) await order.mutateAsync(placed(from.siblings, from.node, value.index));
        await save.mutateAsync({ code: start.code, version: start.version, name: value.name, names: readNames(value.names)!, active: value.active });
        onSaved();
      } catch { /* shown below the fields */ }
    },
  });
  return (
    <form.AppForm>
      <form.Frame refusal={failure} className="grid gap-4">
        <Notice tone="info">{t('editText')}</Notice>
        <form.Fields canWrite>
          <form.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={common('mainName')} maxLength={100} />}</form.AppField>
          <form.AppField name="names" validators={{ onSubmit: namesJson }}>{(field) => <field.TextAreaInput label={common('otherNames')} placeholder={NAMES_EXAMPLE} spellCheck={false} />}</form.AppField>
          {from && <form.AppField name="index" validators={{ onSubmit: between(1, from.siblings.length) }}>{(field) => <field.NumberInput label={common('indexOf', { count: from.siblings.length })} />}</form.AppField>}
          <form.AppField name="active">{(field) => <field.CheckInput label={t('isOn')} disabled={start.fixed} />}</form.AppField>
        </form.Fields>
        {start.fixed && <p className="text-muted-foreground">{t('fixed')}</p>}
        {failure && <SaveFailure error={failure} onReload={onReload} />}
        <form.Buttons canWrite onCancel={onCancel} />
      </form.Frame>
      <OffQuestion program={start} open={question !== null} onAnswer={answer} />
    </form.AppForm>
  );
}
