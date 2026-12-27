type Choice = { value: string; label: string };
/** How gridnova edits a column. Text, unless `options`, `tree`, `names`, `number` or `toggle` says otherwise. */
export type ColumnEdit<T> = {
  /** What the editor starts with. */
  value: (row: T) => string;
  options?: (row: T) => Choice[];
  /** Any number of `options`. The value is `severalText` of theirs. */
  several?: true;
  /** Whole numbers, zero or more. The value is its digits. */
  number?: true;
  /** Two levels, of which only the lower one can be chosen. A branch without `options` can be chosen itself. */
  tree?: (row: T) => (Choice & { options?: Choice[] })[];
  /** The value is `namesText`: a name for each language of `options`. This is what the select of the languages is called. */
  names?: string;
  /** The value is `true` or `false`. A click, Space or Enter turns it over, and the cell shows it with a `CellSwitch`. */
  toggle?: true;
  /** Texts to choose from. Any other text can be typed too. */
  suggestions?: string[];
  /** Opens the place where a value is set that is more than a cell can hold. The cell itself is only read: nothing is typed or pasted into it. */
  open?: (row: T) => void;
  required?: true;
  /** The longest text. */
  most?: number;
  upperCase?: true;
  /** Our own check of what is not empty: a key of `fieldErrors`. */
  check?: (value: string, row: T) => string | undefined;
  /** Leave it out where every row has the field. */
  when?: (row: T, isNew: boolean) => boolean;
  /** What the backend calls the field, when that is not the key of the column. */
  field?: string;
  /** The row with that value. The cell shows it in its usual look, and it is what is saved. */
  put: (row: T, value: string) => T;
};

/** The part of a `ColumnEdit` that the grid must know when its columns are made. */
export type EditLook = Pick<ColumnEdit<never>, 'required' | 'most' | 'upperCase' | 'names'> & { kind: 'text' | 'suggest' | 'dialog' | 'number' | 'select' | 'multiselect' | 'treeselect' | 'names' | 'toggle' };
export const lookOf = <T,>({ required, most, upperCase, names, options, several, number, tree, toggle, suggestions, open }: ColumnEdit<T>): EditLook =>
  ({ required, most, upperCase, names, kind: toggle ? 'toggle' : open ? 'dialog' : suggestions ? 'suggest' : names ? 'names' : tree ? 'treeselect' : options ? (several ? 'multiselect' : 'select') : number ? 'number' : 'text' });

/** Several values as one text, always in the same order, so that choosing the same ones again is no change. */
export const severalText = (values: string[]) => values.toSorted().join(',');
export const severalOf = (text: string) => text.split(',').filter(Boolean);
