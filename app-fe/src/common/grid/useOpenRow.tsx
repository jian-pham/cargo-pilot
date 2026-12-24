'use client';
import { CheckIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type MouseEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import { useReportUnsaved } from '@/common/navigation/unsaved';
import { useShortcuts } from '@/common/shortcuts';
import { pressed, useKeys } from '@/common/shortcuts/registry';
import { Button } from '@/common/ui/button';
import type { ColumnDef, GridApi } from './CargoDataGrid';
import { type ColumnEdit, NEW_ROW, type RowEditing } from './rowEditing';

/** A row as the grid holds it. gridnova writes what is typed into its rows, and those of the query cache must stay as they are. */
export type Line<T> = { row: T; typed: Record<string, string>; isNew?: true };
type Column<T> = { key: string; edit?: ColumnEdit<T> };
/** The part of a `ColumnEdit` that the grid must know when its columns are made. */
export type EditLook = Pick<ColumnEdit<never>, 'required' | 'most' | 'upperCase'> & { kind: 'text' | 'number' | 'select' | 'treeselect' };
export const lookOf = <T,>({ required, most, upperCase, number, options, tree }: ColumnEdit<T>): EditLook =>
  ({ required, most, upperCase, kind: tree ? 'treeselect' : options ? 'select' : number ? 'number' : 'text' });

type Options<T> = {
  editing: RowEditing<T> | undefined; columns: Column<T>[]; rows: T[];
  /** Whether `rows` are what was asked for. */
  ready: boolean;
  rowKey: (row: T) => string | number; grid: GridApi<Line<T>> | null; refetch: () => unknown;
  /** Whether the menu of a row is open, which has the keyboard then. */
  menuOpen: boolean;
};
const IDLE = { saving: false, dirty: false, error: null as unknown };
/** React has drawn by then what the query cache got. */
const drawnAgain = () => new Promise((done) => { setTimeout(done); });

/**
 * The row of a list that is open in the editors of gridnova. The grid saves or gives up an open row whenever it gets other rows, so
 * the list keeps showing `lines` as they were until the row is closed.
 */
export function useOpenRow<T>({ editing, columns, rows, ready, rowKey, grid, refetch, menuOpen }: Options<T>) {
  const t = useTranslations('common');
  const fieldErrors = useTranslations('fieldErrors');
  const errorText = useErrorText();
  const plain = useMemo(() => rows.map((row): Line<T> => ({ row, typed: {} })), [rows]);
  const [held, setHeld] = useState<{ job: NonNullable<RowEditing<T>['job']>; lines: Line<T>[]; scope: string } | null>(null);
  const [{ saving, dirty, error }, setState] = useState(IDLE);
  /** The new record, when the list does not show it. */
  const [added, setAdded] = useState<string | number | null>(null);
  /** What the list shows since the user chose to stay in the open row. */
  const [stayed, setStayed] = useState<string | null>(null);

  const job = (held || ready ? editing?.job : null) ?? null;
  if (job !== (held?.job ?? null)) {
    const blank = job?.blank;
    setHeld(job && { job, scope: editing!.scope, lines: blank ? plain.toSpliced(blank.at(rows), 0, { row: blank.row, typed: {}, isNew: true }) : plain });
    setState(IDLE);
    setStayed(null);
    if (job) setAdded(null);
  }

  const latest = useRef({ editing, columns, fieldErrors });
  useEffect(() => { latest.current = { editing, columns, fieldErrors }; });
  const open = useRef<Line<T> | null>(null);
  /** What the backend refused, until another value is typed. */
  const refused = useRef<{ key: string; value: string; message: string }[]>([]);
  /** The row to go to when the list has its new rows. */
  const goTo = useRef<string | number | null>(null);
  const editOf = useCallback((key: string) => latest.current.columns.find((column) => column.key === key)!.edit!, []);
  const keyOf = (line: Line<T>) => (line.isNew ? NEW_ROW : rowKey(line.row));
  const isOpen = (line: Line<T>) => held !== null && keyOf(line) === held.job.key;

  // `rowKey` is another function at every drawing, and says the same, so the effects do not wait for it.
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (!held || !grid) return;
    open.current = held.lines.find((line) => keyOf(line) === held.job.key) ?? null;
    refused.current = [];
    // An index stands before the name, and is seldom what somebody wants to change.
    const first = latest.current.columns.find(({ edit }) => edit && !edit.number && open.current && (edit.when?.(open.current.row, open.current.isNew === true) ?? true));
    if (open.current && grid.startRowEdit(held.job.key, first?.key)) return;
    open.current = null;
    latest.current.editing?.done();
  }, [held, grid]);

  // Refused: the row opens again with what was typed, and the fields that the backend named are marked.
  useEffect(() => {
    if (error == null || !grid || !open.current) return;
    grid.startRowEdit(keyOf(open.current), refused.current[0]?.key);
    if (refused.current.length) grid.stopRowEdit();
  }, [error, grid]);

  useEffect(() => {
    if (held || !grid || goTo.current === null) return;
    const at = plain.findIndex((line) => keyOf(line) === goTo.current);
    goTo.current = null;
    if (at >= 0 && !menuOpen) grid.setFocusedCell(at, 0);
  }, [held, plain, grid]);
  /* eslint-enable react-hooks/exhaustive-deps */

  const next = editing?.next ?? null;
  useEffect(() => { if (next && !saving && grid?.isEditing && !grid.stopRowEdit()) latest.current.editing?.stay(); }, [next, saving, grid]);

  const typedAt = dirty || error != null;
  const left = held !== null && !saving && editing!.scope !== held.scope;
  useEffect(() => { if (left && !typedAt) grid?.stopRowEdit(true); }, [left, typedAt, grid]);
  useReportUnsaved(held !== null && (typedAt || saving));
  const save = () => { grid?.stopRowEdit(); };
  useShortcuts(held && !saving ? { 'form.save': save } : {});

  function close() {
    open.current = null;
    editing!.done();
  }
  async function send(line: Line<T>) {
    const isNew = line.isNew === true;
    const typed = Object.fromEntries(columns.flatMap(({ key, edit }) => (edit && (edit.when?.(line.row, isNew) ?? true) ? [[key, line.typed[key] ?? edit.value(line.row)]] : [])));
    setState({ saving: true, dirty: true, error: null });
    try {
      const key = await editing!.save(line.row, typed, isNew) ?? null;
      await drawnAgain();
      goTo.current = key ?? keyOf(line);
      if (isNew) setAdded(key);
      // What was typed stays in the row until the list has drawn the new one.
      close();
    } catch (failure) {
      refused.current = columns.flatMap(({ key, edit }) => {
        const message = key in typed ? errorText.field(failure, edit?.field ?? key) : undefined;
        return message ? [{ key, value: typed[key]!, message }] : [];
      });
      setState({ saving: false, dirty: true, error: failure });
      editing!.stay();
    }
  }
  /** The grid closed the row: saved, or given up. */
  function onRowEditStop({ cancelled }: { cancelled: boolean }) {
    const line = open.current;
    if (!line) return;
    const changed = line.isNew || columns.some(({ key, edit }) => edit && key in line.typed && line.typed[key] !== edit.value(line.row));
    if (!cancelled && changed) return void send(line);
    line.typed = {};
    close();
  }
  /** Somebody else was faster: the row opens again with their values. */
  async function reload() {
    const line = open.current;
    open.current = null;
    grid?.stopRowEdit(true);
    if (line) line.typed = {};
    await refetch();
    await drawnAgain();
    editing!.restart();
  }

  const rowValidator = useCallback(({ typed }: Line<T>) =>
    Object.fromEntries(refused.current.filter(({ key, value }) => typed[key] === value).map(({ key, message }) => [key, message])), []);
  /** What makes a column of the grid one that can be edited. */
  const editorOf = useCallback((key: string, { kind, required, most, upperCase }: EditLook): Partial<ColumnDef<Line<T>>> => {
    const value = ({ row, typed }: Line<T>) => typed[key] ?? editOf(key).value(row);
    return {
      editor: kind, required, rules: most ? [{ type: 'maxLength', value: most }] : undefined,
      editable: ({ row: line }) => line === open.current && (editOf(key).when?.(line.row, line.isNew === true) ?? true),
      valueGetter: (line) => (kind === 'number' ? Number(value(line)) : value(line)),
      valueSetter: (line, to) => { line.typed[key] = to == null ? '' : String(to); },
      validator: (to, line) => {
        const { fieldErrors: text } = latest.current;
        const wrong = to == null || to === '' ? undefined : editOf(key).check?.(String(to), line.row) as 'invalid' | undefined;
        return wrong && text(wrong);
      },
      ...(kind === 'text' && { parser: (text: string) => (upperCase ? text.trim().toUpperCase() : text.trim()) }),
      ...(kind === 'select' && { options: (line: Line<T>) => editOf(key).options!(line.row) }),
      ...(kind === 'treeselect' && { treeSelect: { leafOnly: true, tree: (line: Line<T>) => editOf(key).tree!(line.row).map(({ options, ...branch }) => ({ ...branch, children: options })) } }),
    };
  }, [editOf]);

  /** What a cell shows while its value is on the way to the backend. Undefined where nothing was typed. */
  function shownTyped(key: string, line: Line<T>, cell: (row: T) => ReactNode): ReactNode | undefined {
    const typed = line.typed[key];
    const edit = columns.find((column) => column.key === key)?.edit;
    if (typed === undefined || !edit) return undefined;
    if (edit.put) return cell(edit.put(line.row, typed));
    const choices = edit.options?.(line.row) ?? edit.tree?.(line.row).flatMap((branch) => branch.options ?? [branch]);
    return choices?.find(({ value }) => value === typed)?.label ?? typed;
  }

  const touched = () => { if (held && !saving && !dirty) setState((now) => ({ ...now, dirty: true })); };
  /** For the element around the grid. The editors keep their keys from the page, so the shortcut that saves is caught on its way in. */
  const watch = {
    onInputCapture: touched,
    onMouseDownCapture: (e: MouseEvent) => { if ((e.target as Element).closest('[role=option], [role=treeitem]')) touched(); },
    onKeyDownCapture: (e: KeyboardEvent) => {
      if (!held) return;
      if (e.key === 'Enter' && (e.target as Element).closest('[role=combobox]')) touched();
      if (pressed(e.nativeEvent) !== useKeys.getState()['form.save']) return;
      e.preventDefault();
      e.stopPropagation();
      save();
    },
  };
  const buttons = (
    <span className="absolute inset-0 flex">
      <Button variant="ghost" className="h-full flex-1 rounded-none px-0 text-primary focus-visible:ring-inset" disabled={saving} aria-label={t('save')} title={t('save')} data-testid="action-row-save" onClick={save}><CheckIcon aria-hidden /></Button>
      <Button variant="ghost" className="h-full flex-1 rounded-none px-0 focus-visible:ring-inset" disabled={saving} aria-label={t('cancel')} title={t('cancel')} data-testid="action-row-cancel" onClick={() => grid?.stopRowEdit(true)}><XIcon aria-hidden /></Button>
    </span>
  );
  const notices = (
    <>
      {error != null && <SaveFailure error={error} onReload={() => void reload()} />}
      {added !== null && !held && !rows.some((row) => rowKey(row) === added) && <Notice tone="success">{t('addedElsewhere', { name: String(added) })}</Notice>}
      <ConfirmDialog open={left && typedAt && stayed !== editing!.scope} title={t('leaveTitle')} text={t('leaveText')} action={t('leave')}
        onCancel={() => { setStayed(editing!.scope); grid?.startRowEdit(held!.job.key); }} onConfirm={() => grid?.stopRowEdit(true)} />
    </>
  );
  return { lines: held?.lines ?? plain, held: held !== null, keyOf, isOpen, buttons, notices, watch, onRowEditStop, rowValidator, editorOf, shownTyped };
}
