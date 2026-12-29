'use client';
import { ArrowLeftIcon, RotateCcwIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { Button } from '@/common/ui/button';
import { isChanged } from '../button-settings';
import type { Settings } from '../../types';
import type { ButtonPart } from '../useButtonsForm';
import { ButtonConditions } from './ButtonConditions';
import { ButtonFields } from './ButtonFields';
import { ButtonGroupFields } from './ButtonGroupFields';

type Props = Omit<ButtonPart, 'put'> & { change: (fields: Partial<Settings>) => void; onBack: () => void };

/** All values of one button. Nothing is saved by going back to the list. */
export function ButtonEditor({ change, onBack, ...given }: Props) {
  const t = useTranslations('programButtons');
  const common = useTranslations('common');
  const { form, data, at, values: { buttons } } = given;
  const button = buttons[at]!;
  // One that was typed now may have the id of one that is saved, so its place counts too.
  const saved = data.buttons.find(({ values }) => values.id === button.id && buttons.findIndex(({ id }) => id === values.id) === at);
  const [isNew] = useState(!saved);
  const standard = isNew ? null : saved?.standard;
  const put: ButtonPart['put'] = (fields, more = {}) => change({ buttons: buttons.map((one, i) => (i === at ? { ...one, ...fields } : one)), ...more });
  const part: ButtonPart = { ...given, put };
  return (
    <div data-testid="button-editor" className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" data-testid="action-all-buttons" onClick={onBack}><ArrowLeftIcon aria-hidden />{t('all')}</Button>
        <span className="min-w-0 flex-1 truncate font-medium">{button.name}</span>
        {isChanged(button, standard) && <Button variant="outline" size="sm" data-testid="action-to-standard" onClick={() => put(standard!)}><RotateCcwIcon aria-hidden />{t('toStandard')}</Button>}
        {!standard && <Button variant="outline" size="sm" data-testid="action-delete-button" onClick={() => { onBack(); change({ buttons: buttons.filter((_, i) => i !== at) }); }}><Trash2Icon aria-hidden />{common('delete')}</Button>}
      </div>
      {saved?.missing && <Notice tone="warning">{t('missingText')}</Notice>}
      <ButtonFields {...part} isNew={isNew} ofPage={!!standard} />
      <ButtonGroupFields {...part} />
      <form.AppField name={`buttons[${at}].shown`}>{(input) => <input.CheckInput label={t('shown')} />}</form.AppField>
      {button.place === 'LIST' ? <p className="text-muted-foreground">{t('noConditions')}</p> : <ButtonConditions {...part} />}
    </div>
  );
}
