'use client';
import { useState } from 'react';
import { useAppForm } from '@/common/form';
import { fromDay } from '@/common/form/date';
import { readAmount } from '@/common/form/amount';
import { useSaveBill } from './hooks';
import { type EditedLine, linesOf } from './lines';
import type { Bill, BillInput, BillStart } from './types';

const valuesOf = (bill: Bill | null, { vatWay, localCurrency }: BillStart, lines: EditedLine[]) => ({
  number: bill?.number ?? '', customerId: bill ? String(bill.customerId) : '', billDate: bill?.billDate ?? fromDay(new Date()), departureDate: bill?.departureDate ?? '',
  currency: bill?.currency ?? '',
  // Of a bill in the currency of the company it is 1, which is no rate for another currency.
  rate: bill && bill.currency !== localCurrency ? bill.rate : '', vat: vatWay === 'BY_HAND' ? bill?.vat ?? '' : '', lines,
});

const inputOf = (value: ReturnType<typeof valuesOf>, { vatWay, localCurrency }: BillStart, version: number): BillInput => ({
  number: value.number, customerId: Number(value.customerId), billDate: value.billDate, departureDate: value.departureDate || null, currency: value.currency || null,
  rate: value.currency === localCurrency ? null : readAmount(value.rate) || null, vat: vatWay === 'BY_HAND' ? readAmount(value.vat) : null,
  lines: value.lines.map(({ description, amount, vatPercent }) => ({ description, amount, vatPercent })), version,
});

/** The form of a bill. `start` says how the bill is made. */
export function useBillForm(bill: Bill | null, start: BillStart, onSaved: (bill: Bill) => void) {
  // What the form started from. Its version tells the backend whether somebody else was faster.
  const [first] = useState(bill);
  const [made] = useState(start);
  const save = useSaveBill(first?.id ?? null);
  // Made once: each line gets a number of its own, by which the table knows it.
  const [lines] = useState(() => linesOf(first));
  const form = useAppForm({
    defaultValues: valuesOf(first, made, lines),
    onSubmit: async ({ value }) => {
      try {
        onSaved((await save.mutateAsync(inputOf(value, made, first?.version ?? 0))).data);
      } catch { /* shown below the fields */ }
    },
  });
  return { first, made, form, save };
}
