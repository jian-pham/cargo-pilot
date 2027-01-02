'use client';
import { useTranslations } from 'next-intl';
import { GateTabs } from '@/common/gate/GateTabs';
import { Card, CardContent } from '@/common/ui/card';
import type { OpenBl } from '../gate';
import { BlBooking } from './BlBooking';
import { BlContainers } from './BlContainers';
import { BlFreight } from '../freight/BlFreight';
import { BlMarks } from './BlMarks';

/** Every field that any company has, and not one word about options. */
export function BlFields({ open, disabled }: { open: OpenBl; disabled: boolean }) {
  const t = useTranslations('demoBl');
  const { form, round } = open;
  return (
    <>
      <Card>
        <CardContent className="grid items-start gap-4 @xl:grid-cols-2 @4xl:grid-cols-4">
          <form.AppField name="number">{(field) => <field.TextInput label={t('number')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
          <form.AppField name="masterNumber">{(field) => <field.TextInput label={t('masterNumber')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
          <form.AppField name="bookingNumber">{(field) => <field.TextInput label={t('bookingNumber')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
          <form.AppField name="salesPerson">{(field) => <field.TextInput label={t('salesPerson')} maxLength={100} autoComplete="off" />}</form.AppField>
        </CardContent>
      </Card>
      <GateTabs>{{
        booking: <BlBooking open={open} disabled={disabled} />,
        containers: <BlContainers key={round} open={open} disabled={disabled} />,
        marks: <BlMarks open={open} />,
        freight: <BlFreight key={round} open={open} disabled={disabled} />,
      }}</GateTabs>
    </>
  );
}
