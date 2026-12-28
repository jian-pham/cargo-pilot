import type { Choice, Settings } from './types';

/** What a company set for the fields of one form (settings.md). Without values everything is as the product has it. */
export type FieldSettings = {
  /** Not drawn, but its value stays and is sent. */
  hidden: (field: string) => boolean;
  /** Beside what the product requires itself. The backend checks it too. */
  required: (field: string) => boolean;
  /** What a new record starts with, or ''. */
  initial: (field: string) => string;
  /** All choices of a field, also inactive ones. */
  choices: (field: string) => Choice[];
};

export function fieldSettings({ values, choices }: Pick<Settings, 'values' | 'choices'> = { values: {}, choices: {} }): FieldSettings {
  return {
    hidden: (field) => values[`field.${field}.use`] === 'hidden',
    required: (field) => values[`field.${field}.use`] === 'required',
    initial: (field) => String(values[`field.${field}.initial`] ?? ''),
    choices: (field) => choices[field] ?? [],
  };
}

/** A code without a name is shown as it is. */
export const choiceName = (choices: Choice[], code: string) => choices.find((choice) => choice.code === code)?.name ?? code;
