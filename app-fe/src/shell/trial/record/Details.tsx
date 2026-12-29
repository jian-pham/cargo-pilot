'use client';
import { useState } from 'react';
import { DetailList } from '@/common/components/record/DetailList';
import { Notice } from '@/common/components/feedback/Notice';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { type Shipment, useShipments } from './shipments';

export const Status = ({ open }: { open: boolean }) => <StatusLabel tone={open ? 'success' : 'neutral'}>{open ? 'Open' : 'Closed'}</StatusLabel>;

/** To read, and with a button to change. `wide` has the room of a whole tab. */
export function Details({ one, editing, onDone, wide = false }: { one: Shipment; editing: boolean; onDone: () => void; wide?: boolean }) {
  const save = useShipments((state) => state.save);
  const [saved, setSaved] = useState(false);
  const form = useAppForm({
    defaultValues: one,
    onSubmit: ({ value }) => { save(value); setSaved(true); onDone(); },
  });
  if (!editing) {
    return (
      <>
        {saved && <Notice tone="success">Saved, in this browser only.</Notice>}
        <DetailList items={[
          { label: 'Customer', value: one.customer }, { label: 'From', value: one.from }, { label: 'To', value: one.to }, { label: 'Vessel', value: one.vessel },
          { label: 'Departure', value: one.departure }, { label: 'Terms', value: one.terms }, { label: 'Note', value: one.note || null },
        ]} />
      </>
    );
  }
  return (
    <form.AppForm>
      <form.Frame className="grid gap-4">
        <form.Fields canWrite className={wide ? 'grid grid-cols-3 items-start' : undefined}>
          <form.AppField name="customer" validators={{ onSubmit: required }}>{(field) => <field.TextInput label="Customer" />}</form.AppField>
          <form.AppField name="from">{(field) => <field.TextInput label="From" />}</form.AppField>
          <form.AppField name="to">{(field) => <field.TextInput label="To" />}</form.AppField>
          <form.AppField name="vessel">{(field) => <field.TextInput label="Vessel" />}</form.AppField>
          <form.AppField name="departure">{(field) => <field.DateInput label="Departure" />}</form.AppField>
          <form.AppField name="terms">{(field) => <field.TextInput label="Terms" />}</form.AppField>
          <form.AppField name="note">{(field) => <field.TextAreaInput label="Note" className={wide ? 'col-span-3' : undefined} />}</form.AppField>
        </form.Fields>
        <form.Buttons canWrite onCancel={() => { form.reset(one); onDone(); }} />
      </form.Frame>
    </form.AppForm>
  );
}
