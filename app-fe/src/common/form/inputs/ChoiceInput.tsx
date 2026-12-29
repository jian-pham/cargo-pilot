'use client';
import { choiceName } from '@/common/settings/fields';
import type { Choice } from '@/common/settings/types';
import { ComboInput } from './ComboInput';
import type { Common } from '../labelled';

type Props = Common & {
  /** All of the list, as the settings of the form have them. */
  choices: Choice[];
  /** What the record had when the form opened. It stays to be chosen, also when it is inactive by now. */
  saved?: string | null;
};

/** One of a choice list, or none. */
export function ChoiceInput({ choices, saved, ...props }: Props) {
  const offered = choices.filter(({ code, active }) => active || code === saved).map(({ code, name }) => ({ value: code, label: name }));
  return <ComboInput {...props} options={offered} selected={saved ? { value: saved, label: choiceName(choices, saved) } : undefined} />;
}
