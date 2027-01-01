import type { Opts } from '@/common/logic/sheet';
import type { Line } from './lines';
import type { Changes, Chosen, Gate, GateRecord, Stages, Typed } from './spec';

// What happens to the values of a form at each stage. Nothing here knows the form or the screen, so each can be read and tried by itself.

type Of<V extends object> = Pick<Gate<GateRecord, V, object>, 'steps' | 'lines' | 'parts'>;
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const entries = <V extends object>(values: V) => Object.entries(values) as [keyof V & string, V[keyof V]][];

/** The stages of the choices that count, in the order of the gate. Each sees what the one before it changed. */
function through<V extends object>({ steps }: Of<V>, chosen: Chosen, values: V, run: (stages: Stages<V>, now: V) => Changes<V> | undefined): V {
  return steps.reduce((now, { option, choices }) => ({ ...now, ...run(choices[chosen[option] ?? ''] ?? {}, now) }), values);
}
const loaded = <V extends object>(gate: Of<V>, chosen: Chosen, values: V) => through(gate, chosen, values, ({ afterLoad }, now) => afterLoad?.(now));

/** What a new record starts with. */
export const startOf = <V extends object>(gate: Of<V>, chosen: Chosen, { start }: Opts, empty: V): V => loaded(gate, chosen, { ...empty, ...start });

/** Other settings come into a form that is open. What nobody touched starts as they say, and what was typed stays. */
export const withSettings = <V extends object>(gate: Of<V>, chosen: Chosen, now: V, was: V, start: V): V =>
  loaded(gate, chosen, Object.fromEntries(entries(now).map(([name, value]) => [name, same(value, was[name]) ? start[name] : value])) as V);

/** The user changed `field`. */
export const changedBy = <V extends object>(gate: Of<V>, chosen: Chosen, field: string, now: V, was: V, typed: Typed<V>): V =>
  through(gate, chosen, now, ({ change }, next) => change?.[field as keyof V]?.(next, was, typed));

/** Whether the options hide a field: the box, the table, or the whole tab in which it stands. */
export const isHidden = ({ parts }: Pick<Of<object>, 'parts'>, { shows }: Opts) => (name: string) =>
  !shows(name, 'form') || parts.some(({ key, fields }) => fields?.includes(name) && !shows(`${key}Tab`));

/**
 * What nobody can see is not what the user wants to save. It goes back to what the form started with: a stored value stays as it was saved, and one that was typed before the
 * field was hidden is dropped.
 */
function withoutHidden<V extends object>(gate: Of<V>, opts: Opts, now: V, start: V): V {
  const hidden = isHidden(gate, opts);
  return Object.fromEntries(entries(now).map(([name, value]) => [name, hidden(name) ? start[name] : value])) as V;
}

/**
 * The same for a hidden column, line by line. Only of what is sent: the table that is open keeps its own rows, and would show what the form no longer has when the column comes
 * back.
 */
export function withoutHiddenColumns<V extends object>(gate: Of<V>, opts: Opts, now: V, start: V): V {
  return Object.fromEntries(entries(now).map(([name, value]) => {
    const columns = gate.lines[name]?.filter(({ field }) => !opts.shows(field, 'grid')) ?? [];
    if (!columns.length) return [name, value];
    const before = new Map((start[name] as Line[]).map((line) => [line.id, line]));
    return [name, (value as Line[]).map((line) => ({ ...line, ...Object.fromEntries(columns.map(({ field }) => [field, before.get(line.id)?.[field] ?? ''])) }))];
  })) as V;
}

/** Save was pressed. */
export const toSubmit = <V extends object>(gate: Of<V>, chosen: Chosen, opts: Opts, now: V, start: V): V =>
  through(gate, chosen, withoutHidden(gate, opts, now, start), ({ beforeSubmit }, next) => beforeSubmit?.(next));

/** The fields that are not as they were, with what they become. */
export const differences = <V extends object>(now: V, next: V) => entries(next).filter(([name, value]) => !same(value, now[name]));
