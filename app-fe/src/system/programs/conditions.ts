import type { Comparison } from '@/common/buttons/types';
import { ApiFailure } from '@/common/api/http';

/** Of a record, to ask in a condition. Without `values` it is any text. */
export type AskedField = { name: string; values: string[] };

export const takesValues = (comparison: Comparison) => comparison !== 'EMPTY' && comparison !== 'NOT_EMPTY' && comparison !== 'CHANGED';
/** As many values as the comparison takes. */
export const valuesFor = (comparison: Comparison, values: string[]) => (!takesValues(comparison) ? [] : comparison === 'ONE_OF' ? values : values.slice(0, 1));

/** What the form found wrong itself, in the way of an answer of the backend: most of its fields are not on the page when it is checked. `wrong` holds keys of `fieldErrors` by field. */
export const refusalOf = (wrong: Record<string, string>, text: (key: 'invalid') => string) =>
  new ApiFailure({ code: 'invalid', status: 422, message: '', detail: '', fields: Object.entries(wrong).map(([name, code]) => ({ name, code, message: text(code as 'invalid') })) });
