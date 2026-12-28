import type { Comparison } from '@/common/buttons/types';

export const takesValues = (comparison: Comparison) => comparison !== 'EMPTY' && comparison !== 'NOT_EMPTY' && comparison !== 'CHANGED';
/** As many values as the comparison takes. */
export const valuesFor = (comparison: Comparison, values: string[]) => (!takesValues(comparison) ? [] : comparison === 'ONE_OF' ? values : values.slice(0, 1));
