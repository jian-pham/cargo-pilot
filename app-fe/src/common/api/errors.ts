'use client';
import { useTranslations } from 'next-intl';
import { ApiFailure } from './client';

/** Turns any failure of a call into text. A code without a translation reads as an unknown error. */
export function useErrorText() {
  const errors = useTranslations('errors');
  const fields = useTranslations('fieldErrors');
  return {
    message(error: unknown): string {
      const code = (error instanceof ApiFailure ? error.error.code : 'unknown') as 'unknown';
      return errors(errors.has(code) ? code : 'unknown');
    },
    /** What the backend refused about one field, or undefined when it did not. */
    field(error: unknown, name: string): string | undefined {
      const found = error instanceof ApiFailure ? error.error.fields.find((f) => f.name === name) : undefined;
      if (!found) return undefined;
      const code = found.code as 'invalid';
      return fields(fields.has(code) ? code : 'invalid');
    },
  };
}
