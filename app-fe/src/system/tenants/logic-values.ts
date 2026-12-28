import { ApiFailure } from '@/common/api/http';
import type { LogicOption } from '@/common/logic/types';

/** The entry of a list that follows the product. An empty value would show as nothing chosen. */
export const PRODUCT = '-';
/** A dot in the name of a field would be a field within another. */
export const fieldOf = (name: string) => name.replaceAll('.', '_');
export const isNumber = ({ choices }: LogicOption) => choices.length === 0;

/** What the form holds, by the name of the field. */
export type LogicValues = Record<string, string>;

export const toForm = (options: LogicOption[]): LogicValues =>
  Object.fromEntries(options.map((option) => [fieldOf(option.name), option.value ?? (isNumber(option) ? '' : PRODUCT)]));

/** As they are sent: only those that do not follow the product. */
export const toChosen = (options: LogicOption[], values: LogicValues): Record<string, string> =>
  Object.fromEntries(options.map(({ name }) => [name, values[fieldOf(name)]!.trim()] as const).filter(([, value]) => value !== '' && value !== PRODUCT));

/** The backend refuses `values.bill.vat`, which is `bill_vat` here. */
export function logicRefusal(error: unknown) {
  if (!(error instanceof ApiFailure)) return error;
  const fields = error.error.fields.map((field) => ({ ...field, name: fieldOf(field.name.replace(/^values\./, '')) }));
  return new ApiFailure({ ...error.error, fields }, error.traceId);
}
