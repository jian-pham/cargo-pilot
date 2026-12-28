import { useLocale } from 'next-intl';
import type { LabelOption } from '../options/types';

/** What the fields and columns are called now, in the language of the reader: by the company, and by us. */
export function useShownNames(labels: Map<string, LabelOption>) {
  const locale = useLocale();
  const oursOf = (name: string) => labels.get(name)?.initial[locale] ?? name;
  const nameOf = (name: string) => labels.get(name)?.value?.[locale] ?? oursOf(name);
  return { oursOf, nameOf, bothOf: (name: string) => (nameOf(name) === oursOf(name) ? nameOf(name) : `${nameOf(name)} (${oursOf(name)})`) };
}
