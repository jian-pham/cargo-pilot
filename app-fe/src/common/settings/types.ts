/** One column of a grid, as somebody arranged it. Without a `width` it takes its share of the room. */
export type ColumnChoice = { name: string; width: number | null; hidden: boolean };

/** What counts for this user on one screen. The backend has decided between the levels already (02-design/settings.md). */
export type Settings = {
  place: string; values: Record<string, unknown>; popups: Record<string, Record<string, unknown>>;
  /** In the order in which they stand. One that is `fixed` cannot be hidden. */
  columns: (ColumnChoice & { fixed: boolean })[];
  /** The user arranged them, so there is something to undo. */
  ownColumns: boolean;
  /** Users follow the company. */
  columnsLocked: boolean;
};
