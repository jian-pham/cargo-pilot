'use client';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { FailureNotice, SaveFailure } from '@/common/components/feedback/SaveFailure';
import { usePlaces } from '@/common/form/places';
import { date, required, requiredDate } from '@/common/form/validators';
import type { GridApi } from '@/common/grid/CargoDataGrid';
import { amount, requiredAmount } from '@/common/form/amount';
import { useCustomers } from '../hooks';
import { type EditedLine, MOST_LINES, wrongLines } from '../lines';
import type { Bill, BillStart } from '../types';
import { useBillForm } from '../useBillForm';
import { BillLines } from './BillLines';

type Props = {
  bill: Bill | null;
  /** How this bill is made: today's choices for a new one, its own for a saved one. */
  start: BillStart;
  canWrite: boolean; onSaved: (bill: Bill) => void; onReload?: () => void; onCancel?: () => void;
};

/** The browser calculates nothing: what the bill comes to is shown once it is saved. */
export function BillForm({ bill, start, canWrite, onSaved, onReload, onCancel }: Props) {
  const t = useTranslations();
  const { first, made: { vatWay, rateDateFrom, localCurrency }, form, save } = useBillForm(bill, start, onSaved);
  const [asked, setAsked] = useState('');
  const customers = useCustomers(asked);
  const { currencies } = usePlaces();
  const grid = useRef<GridApi<EditedLine>>(null);
  return (
    <form.AppForm>
      {/* What stands in an open cell is part of what is saved. */}
      <form.Frame refusal={save.error} className="grid gap-4" onSubmitCapture={() => { grid.current?.stopEditing(); }}>
        {!canWrite && <Notice tone="info">{t('common.readOnly')}</Notice>}
        <form.Fields canWrite={canWrite}>
          <form.AppField name="number" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('trialBill.number')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
          <form.AppField name="customerId" validators={{ onSubmit: required }}>
            {(field) => (
              <field.ComboInput label={t('trialBill.customerId')} disabled={!canWrite} onSearch={setAsked} options={(customers.data?.data ?? []).map(({ id, code, name }) => ({ value: String(id), label: `${code} · ${name}` }))}
                selected={first ? { value: String(first.customerId), label: `${first.customerCode} · ${first.customerName}` } : undefined} />
            )}
          </form.AppField>
          <form.AppField name="billDate" validators={{ onSubmit: requiredDate }}>{(field) => <field.DateInput label={t('trialBill.billDate')} disabled={!canWrite} />}</form.AppField>
          <form.AppField name="departureDate" validators={{ onSubmit: rateDateFrom === 'DEPARTURE_DATE' ? requiredDate : date }}>
            {(field) => <field.DateInput label={t('trialBill.departureDate')} disabled={!canWrite} />}
          </form.AppField>
          <form.AppField name="currency">{(field) => <field.ComboInput label={t('trialBill.currency')} disabled={!canWrite} options={currencies} />}</form.AppField>
          {/* It is 1 in the currency of the company. A rule can fill in an empty currency, so then the backend decides. */}
          <form.Subscribe selector={({ values }) => values.currency}>
            {(currency) => currency !== localCurrency && (
              <form.AppField name="rate" validators={{ onSubmit: currency ? requiredAmount : amount }}>
                {(field) => <field.TextInput label={t('trialBill.rateTo', { currency: localCurrency, day: t(`trialBill.rateDates.${rateDateFrom}`) })} inputMode="decimal" autoComplete="off" maxLength={24} />}
              </form.AppField>
            )}
          </form.Subscribe>
          <form.Subscribe selector={({ isSubmitting }) => isSubmitting}>
            {(busy) => (
              <form.AppField name="lines" validators={{ onSubmit: ({ value }) => (value.length === 0 || value.length > MOST_LINES || wrongLines(value).length ? 'invalid' : undefined) }}>
                {() => <BillLines ref={grid} disabled={busy || !canWrite} />}
              </form.AppField>
            )}
          </form.Subscribe>
          {vatWay === 'BY_HAND'
            ? <form.AppField name="vat" validators={{ onSubmit: requiredAmount }}>{(field) => <field.TextInput label={t('trialBill.vat')} inputMode="decimal" autoComplete="off" maxLength={24} />}</form.AppField>
            : <p className="text-muted-foreground" data-testid="vat-worked-out">{t(`trialBill.vatAfterwards.${vatWay}`)}</p>}
        </form.Fields>
        {customers.isError && <FailureNotice error={customers.error} />}
        {save.isError && <SaveFailure error={save.error} onReload={onReload} />}
        <form.Buttons canWrite={canWrite} onCancel={onCancel} />
      </form.Frame>
    </form.AppForm>
  );
}
