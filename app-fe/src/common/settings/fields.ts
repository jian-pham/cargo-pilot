import type { Settings } from './types';

/** What a company set for the fields of one form (settings.md). Without values everything is as the product has it. */
export type FieldSettings = {
  /** Not drawn, but its value stays and is sent. */
  hidden: (field: string) => boolean;
  /** Beside what the product requires itself. The backend checks it too. */
  required: (field: string) => boolean;
  /** What a new record starts with, or ''. */
  initial: (field: string) => string;
};

export function fieldSettings(values: Settings['values'] = {}): FieldSettings {
  return {
    hidden: (field) => values[`field.${field}.use`] === 'hidden',
    required: (field) => values[`field.${field}.use`] === 'required',
    initial: (field) => String(values[`field.${field}.initial`] ?? ''),
  };
}
