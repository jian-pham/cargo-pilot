/** Amounts stay texts from the box to the backend (ADR 0020). They look the same in both languages, as dates do: 1,234.50. */
const PLAIN = /^\d{1,12}(\.\d{1,8})?$/;
const GROUPED = /^\d{1,3}(,\d{3})+(\.\d+)?$/;

/** What was typed or pasted, without the commas between thousands. Text that is no amount stays as it is, to be seen and corrected. */
export function readAmount(text: string): string {
  const typed = text.trim();
  return GROUPED.test(typed) ? typed.replaceAll(',', '') : typed;
}
export const isAmount = (text: string) => PLAIN.test(readAmount(text));
export const showAmount = (amount: string) => (PLAIN.test(amount) ? amount.replace(/^\d+/, (whole) => whole.replace(/\B(?=(\d{3})+$)/g, ',')) : amount);

/** For a box that may stay empty. The backend says when it may not. */
export const amount = ({ value }: { value: string }) => (!value.trim() || isAmount(value) ? undefined : 'invalid');
/** For a box that must be filled in. */
export const requiredAmount = ({ value }: { value: string }) => (value.trim() ? amount({ value }) : 'NotBlank');
