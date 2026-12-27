'use client';
import { useTranslations } from 'next-intl';

/** What a function is called for people. One without a text, such as one of an older version, by its name in the source. */
export function useFunctionName() {
  const t = useTranslations('programButtons');
  return (name: string) => (t.has(`functions.${name}`) ? t(`functions.${name as 'open-program'}`) : name);
}

/** The same for a field of a record, and for its values: a fixed one is the text of the source. */
export function useFieldTexts() {
  const t = useTranslations('programButtons');
  return {
    field: (name: string) => (t.has(`fields.${name}`) ? t(`fields.${name as 'code'}`) : name),
    value: (value: string) => (t.has(`values.${value}`) ? t(`values.${value as 'true'}`) : value),
  };
}
