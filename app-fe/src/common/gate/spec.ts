import type { Envelope, Fetcher } from '@/common/api/types';
import { choicesQuery } from '@/common/logic/queries';
import type { OptSheet } from '@/common/logic/sheet';
import type { Line, LineColumn } from './lines';

/** The choice that counts, by the name of the option. */
export type Chosen = Record<string, string>;
export type GateRecord = { id: number; version: number; /** Those that count for it, as the backend told them. */ choices: Chosen };

/** Values that a callback may give back. Lines are not among them: their table holds its own rows while they are typed. */
export type Changes<V> = { [K in keyof V as V[K] extends Line[] ? never : K]?: V[K] };
/** Gets the values and gives back those that change. It calls nothing, draws nothing, and works out no amount: that is for the backend. */
type Fill<V> = (now: V) => Changes<V>;
/** Whether what stands in a field is what the user typed there, and not what a stage filled in. */
export type Typed<V> = (name: keyof V) => boolean;
/**
 * What one choice does to the values of a form, in the order in which that happens (ADR 0040, point 7). Only for what the sheet cannot say: a first value, a limit and what is
 * done after saving are there.
 */
export type Stages<V> = {
  /** A new record is opened, or other settings come into a form that is open. Not for a stored record as it is opened: that is as it was saved. */
  afterLoad?: Fill<V>;
  /** That field was changed by the user. `was`: all values before it. What this changes calls no other one. */
  change?: { [K in keyof V]?: (now: V, was: V, typed: Typed<V>) => Changes<V> };
  /** Save was pressed, by button or shortcut. The checks and the question come after it. */
  beforeSubmit?: Fill<V>;
};
export type ScreenStep<V> = { option: string; choices: Record<string, Stages<V>> };

/** One option of a form, in a file of its own, as an `OptStep` is in the backend. A choice that does nothing to the values is left out. */
export const screenStep = <V>(option: string, choices: ScreenStep<V>['choices']): ScreenStep<V> => ({ option, choices });

export type GateQuery = { queryKey: string[]; queryFn: () => Promise<Envelope<unknown>> };

/** A tab inside the page. The one without `fields` has every field that stands in no other place. */
export type GatePart = { key: string; fields?: string[] };
type Spec<R, V, I> = {
  /** The code of the program. Its options are the ones that a save tells the backend of. */
  program: string;
  /** The right to save. */
  write: string;
  /** Of the calls: `/demo-bls`. */
  path: string;
  /** The file in `messages` with the name of every field, and `newTitle` and `deleteText`. */
  texts: string;
  sheet: OptSheet;
  steps?: ScreenStep<V>[];
  titleOf: (record: R) => string;
  /** What stands in the form, of a stored record or of a new one. */
  valuesOf: (record: R | null) => V;
  inputOf: (values: V) => I;
  /** What else the screen cannot work without, such as what can be charged. Without one of them there is no form, as without the settings. Inside, the query is asked as usual, and has its answer. */
  needs?: (get: Fetcher) => GateQuery[];
  /** The columns of each field that is a table. */
  lines?: Record<string, LineColumn[]>;
  parts?: GatePart[];
  /** Fields that are always in sight, above the tabs. */
  above?: string[];
};

/**
 * The gate around the screen of one kind of record, as `{Record}Save` is the one of saving it. It says where the record comes from and goes to, and what options do on the way;
 * `ScreenGate` keeps the order.
 */
export function screenGate<R extends GateRecord, V extends object, I extends object>({ steps = [], lines = {}, parts = [], above = [], needs = () => [], ...spec }: Spec<R, V, I>) {
  const twice = steps.find(({ option }, at) => steps.findIndex((step) => step.option === option) !== at);
  if (twice) throw new Error(`${spec.program}: two steps for ${twice.option}`);
  const key = [spec.path.slice(1)];
  const one = (get: Fetcher, id: string) => ({ queryKey: [...key, 'one', id], queryFn: () => get<R>(`${spec.path}/${id}`) });
  const settings = (get: Fetcher) => choicesQuery(get, spec.program);
  return {
    ...spec, steps, lines, parts, above, needs, key, one, settings,
    /** What the server loads first, for the `index.ts` of the page. */
    queries: (get: Fetcher, id: string): GateQuery[] => [settings(get), ...(id === 'new' ? [] : [one(get, id)]), ...needs(get)],
  };
}
export type Gate<R extends GateRecord, V extends object, I extends object> = ReturnType<typeof screenGate<R, V, I>>;
