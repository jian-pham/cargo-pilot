/**
 * A choice of how the system calculates or checks for one company (ADR 0036). A system administrator sets it, the company reads it.
 * All values are texts. `choices` is empty for a number, which has `min` and `max`. `value` is null while the company follows `initial`.
 */
export type LogicOption = {
  name: string; label: string; help: string; programs: string[]; choices: { value: string; label: string }[]; min: string | null; max: string | null; initial: string; value: string | null;
};

/** One that this version does not know is shown as it is stored. */
export const choiceText = ({ choices }: LogicOption, value: string) => choices.find((choice) => choice.value === value)?.label ?? value;
