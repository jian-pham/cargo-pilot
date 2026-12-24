import { toDay } from './date';

/** Checks made before a call. Each returns a key of `fieldErrors`, the same one the backend would answer with. */
export const required = ({ value }: { value: string }) => (value.trim() ? undefined : 'NotBlank');

/** For a NumberInput that must be filled in with more than 0. */
export const positive = ({ value }: { value: number | null }) => (value === null ? 'NotBlank' : value > 0 ? undefined : 'Positive');

/** The length is also in the texts `fieldErrors.passwordLength` and `password.rule`. */
export const newPassword = ({ value }: { value: string }) => (!value ? 'NotBlank' : value.length < 12 ? 'passwordLength' : undefined);

/** Every DateInput needs one of these: what was typed may be no date. */
export const date = ({ value }: { value: string }) => (!value || toDay(value) ? undefined : 'date');
export const requiredDate = ({ value }: { value: string }) => required({ value }) ?? date({ value });

/** For a NumberInput that must be filled in. */
export const between = (min: number, max: number) => ({ value }: { value: number | null }) =>
  (value === null ? 'NotBlank' : value >= min && value <= max ? undefined : 'invalid');

/** For a CheckListInput where at least one must be ticked. */
export const someChosen = ({ value }: { value: string[] }) => (value.length ? undefined : 'NotBlank');
