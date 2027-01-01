import { ApiFailure } from '@/common/api/failure';
import type { GatePart } from './spec';

/** The field of `containers[0].number` is `containers`. */
export const fieldOf = (path: string) => path.split('[')[0]!;

/** In which tabs these fields stand, in the order of the tabs. */
export function partsOf({ parts, above }: { parts: GatePart[]; above: string[] }, names: string[]): string[] {
  const own = names.map(fieldOf).filter((name) => !above.includes(name));
  const others = parts.flatMap(({ fields = [] }) => fields);
  return parts.filter(({ fields }) => own.some((name) => (fields ? fields.includes(name) : !others.includes(name)))).map(({ key }) => key);
}

export const refusedNames = (error: unknown) => (error instanceof ApiFailure ? error.error.fields.map(({ name }) => name) : []);
