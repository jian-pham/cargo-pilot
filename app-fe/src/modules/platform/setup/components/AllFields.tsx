'use client';
import { useTranslations } from 'next-intl';
import { type AnyOption, isChoice } from '../../options/types';
import { Name, Names } from './Names';

type Props = { fields: string[]; options: AnyOption[]; nameOf: (field: string) => string; onChoose: (name: string) => void };

/** The fields of the form, to choose one. */
export function AllFields({ fields, options, nameOf, onChoose }: Props) {
  const t = useTranslations('setup');
  const kindOf = (field: string) => { const option = options.filter(isChoice).find((one) => one.name === `field.${field}.use`); return option && (option.value ?? option.initial); };
  return (
    <Names title={t('allFields')} text={t('fieldsText')}>
      {fields.map((name) => <Name key={name} name={name} label={nameOf(name)} mark={kindOf(name)} onChoose={onChoose} />)}
    </Names>
  );
}
