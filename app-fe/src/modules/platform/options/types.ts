import type { Moment } from '@/common/api/moment';

export type OptionValue = string | number | boolean;

/** One thing that the company can set. `value` is null while the company follows `initial`, the value of the product. */
export type Option = {
  name: string; label: string; help: string; type: 'boolean' | 'number' | 'text' | 'choice' | 'country' | 'time-zone'; choices: OptionValue[] | null; initial: OptionValue; value: OptionValue | null;
  /** The screens that share it, with a `value` where one differs. */
  screens: { code: string; name: string; value: OptionValue | null }[];
};

/** `place` is where a value for all of the subject is kept. */
export type OptionSubject = { place: string; label: string; options: Option[] };

/** The configuration file: what the company changed. The backend reads and checks what is in it, so only the name of the download needs these. */
export type OptionFile = { tenant: string; version: number };

/** null means that the place has, or would have, no value of its own. */
export type Difference = { place: string; placeLabel: string; name: string; label: string; type: Option['type']; now: OptionValue | null; then: OptionValue | null };
/** `version` goes back with the confirmation, and is refused when somebody changed an option since. `leftOut` is no longer in the product or the package. */
export type Compared = { version: number; differences: Difference[]; leftOut: string[] };

/** `period` is the first day of the week or month. */
export type Backup = { id: number; kind: 'WEEK' | 'MONTH'; period: string; createdAt: Moment; version: number };
export type BackupDetail = { backup: Backup; file: OptionFile; compared: Compared };
