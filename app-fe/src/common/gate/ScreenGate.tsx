'use client';
import { type ReactNode, useMemo, useState } from 'react';
import { Loading } from '@/common/components/feedback/Loading';
import { ReadFailure, RecordFailure } from '@/common/components/feedback/StatePage';
import { OptsContext } from '@/common/logic/opts';
import { parseNth } from '@/common/navigation/address';
import type { ScreenProps } from '@/common/navigation/page';
import { GateContext } from './context';
import { GateForm } from './GateForm';
import { useGateNeeds, useGateRecord, useGateSettings } from './hooks';
import type { Chosen, Gate, GateRecord } from './spec';
import { type OpenGate, useScreenGate } from './useScreenGate';

type Props<R extends GateRecord, V extends object, I extends object> = {
  of: Gate<R, V, I>; screen: Pick<ScreenProps, 'id' | 'search' | 'tabKey' | 'can'>; tried?: Chosen;
  /** The fields. `rests`: nothing can be typed now, for what a resting form does not reach by itself, such as a list or a table. */
  children: (open: OpenGate<R, V, I>, rests: boolean) => ReactNode;
};

/**
 * The one way into the screen of a record (ADR 0040), as `RecordGate` is the one way to save it. The settings of the company decide what is shown and what is saved, so without
 * them, or without what else the screen `needs`, there is a page with "Try again" and no form. Every field, table, tab and button inside asks by its name, and not one knows an option.
 */
export function ScreenGate<R extends GateRecord, V extends object, I extends object>({ of: gate, screen, tried, children }: Props<R, V, I>) {
  // Saving gives the tab the number of the new one. The form goes on with what it has.
  const [startedNew] = useState(screen.id === 'new');
  const settings = useGateSettings(gate);
  const record = useGateRecord(gate, startedNew ? null : screen.id);
  const needs = useGateNeeds(gate);
  if (!settings.company) return settings.error ? <ReadFailure error={settings.error} onRetry={settings.refetch} /> : <Loading />;
  if (!startedNew && !record.first) return record.error ? <RecordFailure error={record.error} onRetry={record.refetch} /> : <Loading />;
  if (!needs.complete) return needs.error ? <ReadFailure error={needs.error} onRetry={needs.refetch} /> : <Loading />;
  return (
    <Opened gate={gate} record={record.first} company={settings.company} load={settings.load} tried={tried} tabKey={screen.tabKey} nth={parseNth(screen.search)}
      canWrite={screen.can(gate.write)}>{children}</Opened>
  );
}

type OpenedProps<R extends GateRecord, V extends object, I extends object> = Parameters<typeof useScreenGate<R, V, I>>[1] & { gate: Gate<R, V, I>; canWrite: boolean; children: Props<R, V, I>['children'] };

function Opened<R extends GateRecord, V extends object, I extends object>({ gate, canWrite, children, ...start }: OpenedProps<R, V, I>) {
  const open = useScreenGate(gate, start);
  const { texts, lines, parts, above } = gate;
  const { part, setPart } = open;
  const around = useMemo(() => ({ texts, lines, parts, above, part, setPart }), [texts, lines, parts, above, part, setPart]);
  return (
    <GateContext value={around}><OptsContext value={open.opts}>
      <GateForm open={open} canWrite={canWrite}>{(rests) => children(open, rests)}</GateForm>
    </OptsContext></GateContext>
  );
}
