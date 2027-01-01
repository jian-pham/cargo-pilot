import type { useTranslations } from 'next-intl';

export type TextKey = Parameters<ReturnType<typeof useTranslations<never>>>[0];
/**
 * What one choice changes on the screens. `hide`, `require` and `label` go by the name of a field, a column or a fact: `port` means it
 * everywhere, `form.port` and `grid.port` only there, and `button.delete` is a button. Any other part has the name that its `Opt` gives it.
 * What else can be said of a field counts inside a `ScreenGate` (ADR 0040).
 */
type Effect = {
  hide?: string[];
  /** Must be filled in before anything is sent. The backend checks it again, in its `OptStep`. */
  require?: string[];
  /** Is seen, and cannot be changed or pressed. */
  lock?: string[];
  /** What a new record starts with. */
  start?: Record<string, string | number | boolean>;
  /** What a list to choose from offers. What the record has already can be chosen too. */
  offer?: Record<string, string[]>;
  /** May be at most, or at least, the number that was chosen. Only for `*` of a number. The backend checks it again. */
  most?: string[];
  least?: string[];
  /** What it is called instead. */
  label?: Record<string, TextKey>;
  /** Another question before saving. */
  ask?: TextKey;
  /** Another question before a button does what it says, by its name. */
  question?: Record<string, TextKey>;
  /** What the screen does after saving, in a word of its own. */
  after?: string;
};
/** For an option that is a number, in the place of a choice: whatever the number is. */
export const ANY = '*';
/** One sheet for the screens of a module: option, choice, what that changes (ADR 0038). A choice that changes nothing here is left out. */
export type OptSheet = Record<string, Record<string, Effect>>;
export type Place = 'form' | 'grid' | 'button';
export type Limit = { most?: string; least?: string };

/** What all choices together change. */
export type Opts = {
  shows: (name: string, place?: Place) => boolean;
  requires: (name: string) => boolean;
  label: (name: string, place?: Place) => TextKey | undefined;
  locks: (name: string, place?: Place) => boolean;
  start: Record<string, string | number | boolean>;
  offers: (name: string) => string[] | undefined;
  limit: (name: string) => Limit;
  question: (button: string) => TextKey | undefined;
  ask?: TextKey;
  after?: string;
};
export const NO_OPTS: Opts = { shows: () => true, requires: () => false, label: () => undefined, locks: () => false, start: {}, offers: () => undefined, limit: () => ({}), question: () => undefined };

export function readSheet(sheet: OptSheet, chosen: Record<string, string>): Opts {
  const effects = Object.entries(sheet).flatMap(([option, choices]) => [choices[chosen[option] ?? ''] ?? [], choices[ANY] ?? []].flat());
  const names = (kind: 'hide' | 'lock') => {
    const all = new Set(effects.flatMap((effect) => effect[kind] ?? []));
    return (name: string, place?: Place) => all.has(name) || all.has(`${place}.${name}`);
  };
  const hides = names('hide');
  const required = new Set(effects.flatMap(({ require = [] }) => require));
  const labels = Object.assign({}, ...effects.map(({ label }) => label)) as Record<string, TextKey>;
  const merged = <T>(kind: 'start' | 'offer' | 'question') => Object.assign({}, ...effects.map((effect) => effect[kind])) as Record<string, T>;
  const offers = merged<string[]>('offer');
  const questions = merged<TextKey>('question');
  const limits: Record<string, Limit> = {};
  for (const [option, { [ANY]: effect }] of Object.entries(sheet)) {
    for (const kind of ['most', 'least'] as const) for (const name of effect?.[kind] ?? []) limits[name] = { ...limits[name], [kind]: chosen[option] };
  }
  return {
    shows: (name, place) => !hides(name, place),
    locks: names('lock'),
    start: merged('start'),
    offers: (name) => offers[name],
    limit: (name) => limits[name] ?? {},
    question: (button) => questions[button],
    requires: (name) => required.has(name),
    label: (name, place) => labels[`${place}.${name}`] ?? labels[name],
    ask: effects.findLast(({ ask }) => ask)?.ask,
    after: effects.findLast(({ after }) => after)?.after,
  };
}
