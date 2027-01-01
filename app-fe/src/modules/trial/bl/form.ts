import type { useBlEditor } from './useBlEditor';

/** The form of a bill of lading, for the parts of the page that draw its fields. */
export type BlFormApi = ReturnType<typeof useBlEditor>['form'];
