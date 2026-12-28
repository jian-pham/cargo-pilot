import type { Moment } from '@/common/api/moment';
import type { ColumnChoice, Settings } from '@/common/settings/types';

export type OptionValue = string | number | boolean;

/** One thing that the company can choose. `value` is null while the company follows `initial`, the value of the product. */
export type Option = {
  name: string; label: string; help: string; type: 'boolean' | 'number' | 'text' | 'choice' | 'country' | 'time-zone'; choices: OptionValue[] | null; initial: OptionValue; value: OptionValue | null;
  /** The screens that share it, with a `value` where one differs. */
  screens: { code: string; name: string; value: OptionValue | null }[];
};

/** The columns of the list of a screen. `columns` names them. */
export type ColumnsOption = Pick<Option, 'label' | 'help' | 'screens'> & { name: 'columns'; type: 'columns'; choices: null;
  initial: ColumnChoice[]; value: ColumnChoice[] | null; locked: boolean; columns: ColumnName[] };
export type ColumnName = { name: string; label: string; fixed: boolean };
/** A text by the code of its language. */
export type Texts = Record<string, string>;
/** The name of a field or column: ours in every language, and what the company wrote. */
export type LabelOption = Pick<Option, 'label' | 'help' | 'screens'> & { name: `label.${string}`; type: 'label'; choices: null; /** The longest name. */ max: number | null; initial: Texts; value: Texts | null };
export type AnyOption = Option | ColumnsOption | LabelOption;
/** Whether it is chosen from a list. The others are set on the screen itself (02-design/screen-setup.md). */
export const isChoice = (option: AnyOption): option is Option => option.type !== 'columns' && option.type !== 'label';

/** `place` is where a value for all of the subject is kept. */
export type OptionSubject = { place: string; label: string; options: AnyOption[] };
/** What counts for the fields of a screen now, as in `Settings`. */
export const valuesOf = (options: AnyOption[]): Settings['values'] => Object.fromEntries(options.filter(isChoice).map(({ name, value, initial }) => [name, value ?? initial]));

/** The configuration file: what the company changed. The backend reads and checks what is in it, so only the name of the download needs these. */
export type OptionFile = { tenant: string; version: number };

/** null means that the place has, or would have, no value of its own. */
export type Difference = { place: string; placeLabel: string; name: string; label: string } & (
  | { type: Option['type']; now: OptionValue | null; then: OptionValue | null }
  | { type: 'columns'; now: ColumnChoice[] | null; then: ColumnChoice[] | null; nowLocked: boolean; thenLocked: boolean; columns: ColumnName[] }
  | { type: 'label'; now: Texts | null; then: Texts | null }
);
/** `version` goes back with the confirmation, and is refused when somebody changed an option since. `leftOut` is no longer in the product or the package. */
export type Compared = { version: number; differences: Difference[]; leftOut: string[] };

/** `period` is the first day of the week or month. */
export type Backup = { id: number; kind: 'WEEK' | 'MONTH'; period: string; createdAt: Moment; version: number };
export type BackupDetail = { backup: Backup; file: OptionFile; compared: Compared };
