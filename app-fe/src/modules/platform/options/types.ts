export type OptionValue = string | number | boolean;

/** One thing that the company can set. `value` is null while the company follows `initial`, the value of the product. */
export type Option = {
  name: string; label: string; help: string; type: 'boolean' | 'number' | 'text' | 'choice'; choices: OptionValue[] | null; initial: OptionValue; value: OptionValue | null;
  /** The screens that share it, with a `value` where one differs. */
  screens: { code: string; name: string; value: OptionValue | null }[];
};

/** `place` is where a value for all of the subject is kept. */
export type OptionSubject = { place: string; label: string; options: Option[] };
