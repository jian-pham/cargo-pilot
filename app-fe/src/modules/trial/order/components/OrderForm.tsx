'use client';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { SaveFailure } from '@/common/components/feedback/SaveFailure';
import { usePlaces } from '@/common/form/places';
import { required } from '@/common/form/validators';
import type { GridApi } from '@/common/grid/CargoDataGrid';
import { useOpts } from '@/common/logic/opts';
import { amount, requiredAmount } from '@/common/form/amount';
import { BillLines } from '../../bill/components/BillLines';
import { type EditedLine, MOST_LINES, wrongLines } from '../../bill/lines';
import { isOpen } from '../state';
import type { Order } from '../types';
import { useOrderForm } from '../useOrderForm';

/**
 * Every field that any company has, and not one word about options: which are shown, what they are called and which must be filled in is in
 * `opts.ts`. With `lines` the order has a table of them, otherwise the form has the fields of the only one. An order that is issued or cancelled is only read.
 */
export function OrderForm({ order, lines, canWrite, resting, above, onSaved }: {
  order: Order | null; lines: boolean; canWrite: boolean; onSaved: (order: Order) => void;
  /** While something else happens to the order. */
  resting: boolean;
  /** Drawn above the fields. It is told whether something waits to be saved, or is on its way. */
  above: (changed: boolean) => ReactNode;
}) {
  const t = useTranslations('demoOrder');
  const common = useTranslations('common');
  const { form, save } = useOrderForm(order, onSaved);
  const { currencies } = usePlaces();
  const hasPercent = useOpts().shows('vatPercent', 'grid');
  const open = !order || isOpen(order);
  const editable = canWrite && open;
  const grid = useRef<GridApi<EditedLine>>(null);
  return (
    <form.AppForm>
      <form.Subscribe selector={({ isDefaultValue, isSubmitting }) => !isDefaultValue || isSubmitting}>{(changed) => above(changed)}</form.Subscribe>
      {/* What stands in an open cell is part of what is saved. */}
      <form.Frame refusal={save.error} className="grid gap-4" onSubmitCapture={() => { grid.current?.stopEditing(); }}>
        {!canWrite && <Notice tone="info">{common('readOnly')}</Notice>}
        {canWrite && !open && <Notice tone="info">{t(order.state === 'ISSUED' ? 'issuedText' : 'cancelledText')}</Notice>}
        <form.Fields canWrite={editable && !resting} className="grid items-start gap-4 @xl:grid-cols-2">
          <form.AppField name="number">{(field) => <field.TextInput label={t('number')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
          <form.AppField name="customer" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('customer')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="city">{(field) => <field.TextInput label={t('city')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="port">{(field) => <field.TextInput label={t('port')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="taxNumber">{(field) => <field.TextInput label={t('taxNumber')} maxLength={30} autoComplete="off" />}</form.AppField>
          <form.AppField name="currency">{(field) => <field.ComboInput label={t('currency')} disabled={!editable} options={currencies} />}</form.AppField>
          <form.AppField name="rate" validators={{ onSubmit: amount }}>{(field) => <field.TextInput label={t('rate')} inputMode="decimal" autoComplete="off" maxLength={24} />}</form.AppField>
          {!lines && (
            <>
              <form.AppField name="lines[0].description" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('description')} maxLength={200} autoComplete="off" />}</form.AppField>
              <form.AppField name="lines[0].amount" validators={{ onSubmit: requiredAmount }}>{(field) => <field.TextInput label={t('amount')} inputMode="decimal" autoComplete="off" maxLength={24} />}</form.AppField>
              <form.AppField name="lines[0].vatPercent" validators={{ onSubmit: amount }}>{(field) => <field.TextInput label={t('vatPercent')} inputMode="decimal" autoComplete="off" maxLength={6} />}</form.AppField>
            </>
          )}
          <form.AppField name="note">{(field) => <field.TextInput label={t('note')} maxLength={200} autoComplete="off" />}</form.AppField>
          {lines && (
            <div className="@xl:col-span-2">
              <form.Subscribe selector={({ isSubmitting }) => isSubmitting}>
                {(busy) => (
                  <form.AppField name="lines" validators={{ onSubmit: ({ value }) => (value.length === 0 || value.length > MOST_LINES || wrongLines(value, hasPercent).length ? 'invalid' : undefined) }}>
                    {() => <BillLines ref={grid} disabled={busy || resting || !editable} />}
                  </form.AppField>
                )}
              </form.Subscribe>
            </div>
          )}
        </form.Fields>
        {save.isError && <SaveFailure error={save.error} notDrawn={[{ name: 'state', label: t('state') }]} />}
        <form.Buttons canWrite={editable} />
      </form.Frame>
    </form.AppForm>
  );
}
