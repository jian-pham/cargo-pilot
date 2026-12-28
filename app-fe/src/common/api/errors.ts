'use client';
import { useTranslations } from 'next-intl';
import { ApiFailure } from './failure';

/** Turns any failure of a call into text: the backend's own, or ours when no answer of the backend came back. */
export function useErrorText() {
  const errors = useTranslations('errors');
  const fields = useTranslations('fieldErrors');
  return {
    message: (error: unknown): string => (error instanceof ApiFailure ? error.error.message || errors(error.error.status === 503 ? 'unavailable' : 'unknown') : errors('noAnswer')),
    /** What the backend refused about one field, or undefined when it did not. */
    field(error: unknown, name: string): string | undefined {
      const found = error instanceof ApiFailure ? error.error.fields.find((f) => f.name === name) : undefined;
      return found && (found.message || fields('invalid'));
    },
  };
}
