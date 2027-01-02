'use client';
import { useCallback, useState } from 'react';
import { LineTable, useLineCheck } from '@/common/gate/LineTable';
import { useOpts } from '@/common/logic/opts';
import { Card, CardContent } from '@/common/ui/card';
import { type Around, filledIn, startOf } from '../../freight/fill';
import { factsOf } from '../../freight/quantities';
import type { OpenBl } from '../../gate';
import type { BlCharge, FreightTable as TableName } from '../../types';
import { useFreightChoices } from './choices';
import { FreightButtons } from './FreightButtons';
import type { FreightHandles } from './useFreightActions';

type Props = { name: TableName; open: OpenBl; charges: BlCharge[]; handles: FreightHandles; disabled: boolean };

/** One of the three tables, with what fills in its lines and the buttons that make some. */
export function FreightTable({ name, open: { form }, charges, handles, disabled }: Props) {
  const [tall, setTall] = useState(false);
  // Where the boxes of weight and volume are hidden, they are added up from the containers.
  const summed = !useOpts().shows('weightKg', 'form');
  const getBill = useCallback(() => factsOf(form.state.values, summed), [form, summed]);
  const aroundOf = (table: TableName): Around => ({ table, bill: getBill(), charges });
  const choices = useFreightChoices(name, charges, getBill);
  return (
    <Card><CardContent>
      <form.AppField name={name} validators={useLineCheck(name, choices)}>
        {() => (
          <LineTable name={name} disabled={disabled} choices={choices} ticks inSight={tall ? 12 : 4} handle={handles[name]}
            fillIn={(...changed) => filledIn(aroundOf(name), ...changed)} start={(lines) => startOf(aroundOf(name), lines)}
            buttons={(own) => <FreightButtons name={name} own={own} aroundOf={aroundOf} handles={handles} tall={tall} onTall={setTall} />} />
        )}
      </form.AppField>
    </CardContent></Card>
  );
}
