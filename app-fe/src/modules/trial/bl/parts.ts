import { ApiFailure } from '@/common/api/http';

export type PartKey = 'booking' | 'containers' | 'marks' | 'freight';
/** The tabs inside the page, in their order, with the fields that do not stand in the first one. */
const FIELDS: Record<Exclude<PartKey, 'booking'>, string[]> = { containers: ['containers'], marks: ['marks', 'goods'], freight: ['charges', 'costs'] };
/** Above the tabs, so always in sight. */
const ABOVE = ['number', 'masterNumber', 'bookingNumber', 'salesPerson'];
export const PARTS: PartKey[] = ['booking', 'containers', 'marks', 'freight'];

/** In which tabs these fields stand, in the order of the tabs. `containers[0].number` stands where `containers` does. */
export function partsOf(names: string[]): PartKey[] {
  const own = names.map((name) => name.split('[')[0]!).filter((name) => !ABOVE.includes(name));
  const others = Object.values(FIELDS).flat();
  return PARTS.filter((part) => own.some((name) => (part === 'booking' ? !others.includes(name) : FIELDS[part].includes(name))));
}

export const refusedNames = (error: unknown) => (error instanceof ApiFailure ? error.error.fields.map(({ name }) => name) : []);
