'use client';
import { useState } from 'react';
import { useAppForm } from '@/common/form';
import { linesOf } from '../bill/lines';
import { useSaveOrder } from './hooks';
import type { Order } from './types';
import { useTried } from './useTried';
import { inputOf, sentLines, valuesOf } from './values';

/** The form of an order. A new one is made with what is tried, a saved one keeps its own choices. */
export function useOrderForm(order: Order | null, onSaved: (order: Order) => void) {
  const save = useSaveOrder(order?.id ?? null);
  // Made once: each line gets a number of its own, by which the table knows it.
  const [lines] = useState(() => linesOf(order));
  const form = useAppForm({
    defaultValues: valuesOf(order, lines),
    onSubmit: async ({ value }) => {
      const made = order ? {} : { tried: useTried.getState().tried };
      try {
        onSaved((await save.mutateAsync({ ...inputOf({ ...value, lines: sentLines(value.lines) }), ...made, version: order?.version ?? 0 })).data);
      } catch { /* shown below the fields */ }
    },
  });
  return { form, save };
}
