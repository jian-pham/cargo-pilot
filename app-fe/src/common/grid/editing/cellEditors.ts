import type { ColumnDef } from '../CargoDataGrid';
import { type ColumnEdit, type EditLook, severalOf, severalText } from '../columnEdit';
import type { TableLine } from './tableDrafts';

/** What the editors ask when the grid calls them. The columns are made seldom, so the answers must be those of that moment. */
export type CellAccess<T> = {
  canEdit: (line: TableLine<T>, key: string) => boolean;
  editOf: (key: string) => ColumnEdit<T>;
  /** The text of a key of `fieldErrors`. */
  errorText: (key: 'invalid') => string;
  /** The record with what was typed in its cells. */
  typedRow: (line: TableLine<T>) => T;
};
type Editor<T> = Partial<ColumnDef<TableLine<T>>>;

/** Without an editor: the grid turns the value over by itself. */
const toggleCell = <T,>(key: string, { canEdit, editOf }: CellAccess<T>): Editor<T> => ({
  type: 'boolean',
  editable: ({ row: line }) => canEdit(line, key),
  valueGetter: ({ row, typed }) => (typed[key] ?? editOf(key).value(row)) === 'true',
  valueSetter: (line, to) => { line.typed[key] = String(to === true); },
});

const severalCell = <T,>(key: string, { required }: EditLook, { canEdit, editOf, errorText }: CellAccess<T>): Editor<T> => ({
  editor: 'multiselect', required,
  editable: ({ row: line }) => canEdit(line, key),
  options: ({ row }: TableLine<T>) => editOf(key).options!(row),
  valueGetter: ({ row, typed }) => { const chosen = severalOf(typed[key] ?? editOf(key).value(row)); return chosen.length ? chosen : null; },
  // Pasted text has the names, as they were copied.
  valueSetter: (line, to) => {
    const values = Array.isArray(to) ? to.map(String) : severalOf(String(to ?? '')).map((name) => name.trim()).filter(Boolean);
    const options = editOf(key).options!(line.row);
    line.typed[key] = severalText([...new Set(values.map((name) => options.find(({ value, label }) => value === name || label === name)?.value ?? name))]);
  },
  validator: (to, { row }) => {
    const options = editOf(key).options!(row);
    return Array.isArray(to) && to.some((one) => !options.some(({ value }) => value === one)) ? errorText('invalid') : undefined;
  },
});

/** What only some kinds of cells have. */
function extrasOf<T>(key: string, { kind, upperCase, names }: EditLook, { editOf, typedRow }: CellAccess<T>): Editor<T> {
  return {
    ...((kind === 'text' || kind === 'suggest') && { parser: (text: string) => (upperCase ? text.trim().toUpperCase() : text.trim()) }),
    ...(names !== undefined && { languageLabel: names }),
    ...(kind === 'suggest' && { options: () => editOf(key).suggestions!.map((text) => ({ value: text, label: text })) }),
    ...(kind === 'dialog' && { open: (line: TableLine<T>) => editOf(key).open!(typedRow(line)) }),
    ...((kind === 'select' || kind === 'names') && { options: (line: TableLine<T>) => editOf(key).options!(line.row) }),
    ...(kind === 'treeselect' && { treeSelect: { leafOnly: true, tree: (line: TableLine<T>) => editOf(key).tree!(line.row).map(({ options, ...branch }) => ({ ...branch, children: options })) } }),
  };
}

const textCell = <T,>(key: string, look: EditLook, access: CellAccess<T>): Editor<T> => {
  const { kind, required, most } = look;
  const { canEdit, editOf, errorText } = access;
  return {
    // Beside texts, so not at the other side as the grid has numbers.
    ...(kind === 'number' && { type: 'number', align: 'left', numberInput: { decimals: 0, min: 0 } }),
    editor: kind as Exclude<typeof kind, 'toggle'>, required, rules: most ? [{ type: 'maxLength', value: most }] : undefined,
    editable: ({ row: line }) => canEdit(line, key),
    valueGetter: ({ row, typed }) => typed[key] ?? editOf(key).value(row),
    valueSetter: (line, to) => { if (kind !== 'dialog') line.typed[key] = to == null ? '' : String(to); },
    validator: (to, line) => {
      const wrong = to == null || to === '' ? undefined : editOf(key).check?.(String(to), line.row) as 'invalid' | undefined;
      return wrong && errorText(wrong);
    },
    ...extrasOf(key, look, access),
  };
};

/** What makes a column of the grid one whose cells can be edited. A wrong value is written and marked, and said when the table is saved. */
export function cellEditor<T>(key: string, look: EditLook, access: CellAccess<T>): Editor<T> {
  if (look.kind === 'toggle') return toggleCell(key, access);
  return look.kind === 'multiselect' ? severalCell(key, look, access) : textCell(key, look, access);
}
