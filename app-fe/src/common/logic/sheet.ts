import type { useTranslations } from 'next-intl';

type TextKey = Parameters<ReturnType<typeof useTranslations<never>>>[0];
/**
 * What one choice changes on the screens. `hide`, `require` and `label` go by the name of a field, a column or a fact: `port` means it
 * everywhere, `form.port` and `grid.port` only there. Any other part has the name that its `Opt` gives it.
 */
type Effect = {
  hide?: string[];
  /** Must be filled in before anything is sent. The backend checks it again, in its `OptStep`. */
  require?: string[];
  /** What it is called instead. */
  label?: Record<string, TextKey>;
  /** Another question before saving. */
  ask?: TextKey;
  /** What the screen does after saving, in a word of its own. */
  after?: string;
};
/** One sheet for the screens of a module: option, choice, what that changes (ADR 0038). A choice that changes nothing here is left out. */
export type OptSheet = Record<string, Record<string, Effect>>;
export type Place = 'form' | 'grid';

/** What all choices together change. */
export type Opts = {
  shows: (name: string, place?: Place) => boolean;
  requires: (name: string) => boolean;
  label: (name: string, place?: Place) => TextKey | undefined;
  ask?: TextKey;
  after?: string;
};
export const NO_OPTS: Opts = { shows: () => true, requires: () => false, label: () => undefined };

export function readSheet(sheet: OptSheet, chosen: Record<string, string>): Opts {
  const effects = Object.entries(sheet).flatMap(([option, choices]) => choices[chosen[option] ?? ''] ?? []);
  const hidden = new Set(effects.flatMap(({ hide = [] }) => hide));
  const required = new Set(effects.flatMap(({ require = [] }) => require));
  const labels = Object.assign({}, ...effects.map(({ label }) => label)) as Record<string, TextKey>;
  return {
    shows: (name, place) => !hidden.has(name) && !hidden.has(`${place}.${name}`),
    requires: (name) => required.has(name),
    label: (name, place) => labels[`${place}.${name}`] ?? labels[name],
    ask: effects.findLast(({ ask }) => ask)?.ask,
    after: effects.findLast(({ after }) => after)?.after,
  };
}
