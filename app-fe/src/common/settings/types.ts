/** One column of a grid, as somebody arranged it. Without a `width` it takes its share of the room. */
export type ColumnChoice = { name: string; width: number | null; hidden: boolean };

/** One entry of a choice list, with the name for the reader. One that is not `active` is only shown, not offered (choice-lists.md). */
export type Choice = { code: string; name: string; active: boolean };

/** What counts for this user on one screen. The backend has decided between the levels already (02-design/settings.md). */
export type Settings = {
  place: string; values: Record<string, unknown>; popups: Record<string, Record<string, unknown>>;
  /** In the order in which they stand. One that is `fixed` cannot be hidden. */
  columns: (ColumnChoice & { fixed: boolean })[];
  /** The user arranged them, so there is something to undo. */
  ownColumns: boolean;
  /** Users follow the company. */
  columnsLocked: boolean;
  /** By field, in their order. Inactive ones too, because records may have them. */
  choices: Record<string, Choice[]>;
  /** What the company calls a field or column, in the language of the reader. Only those that it renamed. */
  labels: Record<string, string>;
};
/** What the grid of a list needs of them. */
export type Arrangement = Pick<Settings, 'columns' | 'ownColumns' | 'columnsLocked'>;
