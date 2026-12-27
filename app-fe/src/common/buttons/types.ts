/** Above the list, in the side panel of a record, or in the menu of a row. */
export const PLACES = ['LIST', 'PANEL', 'ROW'] as const;
export type Place = (typeof PLACES)[number];
export const STYLES = ['MAIN', 'NORMAL', 'DANGER'] as const;
export type Style = (typeof STYLES)[number];
export const COMPARISONS = ['IS', 'IS_NOT', 'ONE_OF', 'EMPTY', 'NOT_EMPTY'] as const;
/** The last one is for rules only: a button has no record from before. */
export type Comparison = (typeof COMPARISONS)[number] | 'CHANGED';
export type Condition = { field: string; comparison: Comparison; values: string[] };
export type Otherwise = 'GREY' | 'HIDDEN';

/** The function that every page has: it opens the program of `target`. */
export const OPEN_PROGRAM = 'open-program';

/** A button that this user has on a screen, as the backend gives it. Its texts are in their language. */
export type ScreenButton = {
  id: string; function: string; target: string; name: string; icon: string; style: Style; place: Place; group: { id: string; name: string; menu: boolean } | null;
  conditions: Condition[]; otherwise: Otherwise; reason: string;
};
/** What a page does for the functions that it declares, by their names in page-buttons/*.yml of the backend. `disabled` is what the function itself refuses, whatever was set. */
export type Functions = Record<string, { run: () => void; disabled?: boolean }>;
