'use client';
import { useTranslations } from 'next-intl';
import { DetailList } from '@/common/components/record/DetailList';
import { Section } from '@/common/components/record/Section';
import { date, required } from '@/common/form/validators';
import { Opt } from '@/common/logic/opts';
import { amount, showAmount } from '../../bill/amount';
import type { BlFormApi } from '../form';
import type { Bl, BlKind, BlTerm } from '../types';

const KINDS: BlKind[] = ['ORIGINAL', 'SURRENDERED', 'SEAWAY'];
const TERMS: BlTerm[] = ['PREPAID', 'COLLECT'];

/** Who, which way, and what: three columns side by side where there is room. */
export function BlBooking({ form, saved, disabled }: { form: BlFormApi; saved: Bl | null; disabled: boolean }) {
  const t = useTranslations('demoBl');
  return (
    <div className="grid grid-cols-1 items-start gap-4 @3xl:grid-cols-2 @6xl:grid-cols-3">
      <Section title={t('parties')}>
        <form.AppField name="customer" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={t('customer')} maxLength={100} autoComplete="off" />}</form.AppField>
        <form.AppField name="shipper">{(field) => <field.TextInput label={t('shipper')} maxLength={100} autoComplete="off" />}</form.AppField>
        <form.AppField name="consignee">{(field) => <field.TextInput label={t('consignee')} maxLength={100} autoComplete="off" />}</form.AppField>
        <form.AppField name="notifyParty">{(field) => <field.TextInput label={t('notifyParty')} maxLength={100} autoComplete="off" />}</form.AppField>
        <form.AppField name="agent">{(field) => <field.TextInput label={t('agent')} maxLength={100} autoComplete="off" />}</form.AppField>
      </Section>
      <Section title={t('route')}>
        <div className="grid items-start gap-4 @md:grid-cols-2">
          <form.AppField name="carrier">{(field) => <field.TextInput label={t('carrier')} className="@md:col-span-2" maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="vessel">{(field) => <field.TextInput label={t('vessel')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="voyage">{(field) => <field.TextInput label={t('voyage')} maxLength={20} upperCase autoComplete="off" />}</form.AppField>
          <form.AppField name="receipt">{(field) => <field.TextInput label={t('receipt')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="loading">{(field) => <field.TextInput label={t('loading')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="discharge">{(field) => <field.TextInput label={t('discharge')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="delivery">{(field) => <field.TextInput label={t('delivery')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="departure" validators={{ onSubmit: date }}>{(field) => <field.DateInput label={t('departure')} disabled={disabled} />}</form.AppField>
          <form.AppField name="arrival" validators={{ onSubmit: date }}>{(field) => <field.DateInput label={t('arrival')} disabled={disabled} />}</form.AppField>
        </div>
      </Section>
      <Section title={t('cargo')}>
        <div className="grid items-start gap-4 @md:grid-cols-2">
          <form.AppField name="commodity">{(field) => <field.TextInput label={t('commodity')} className="@md:col-span-2" maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="packages">{(field) => <field.NumberInput label={t('packages')} maxLength={7} />}</form.AppField>
          <form.AppField name="weightKg" validators={{ onSubmit: amount }}>{(field) => <field.TextInput label={t('weightKg')} inputMode="decimal" autoComplete="off" maxLength={16} />}</form.AppField>
          <form.AppField name="volumeCbm" validators={{ onSubmit: amount }}>{(field) => <field.TextInput label={t('volumeCbm')} inputMode="decimal" autoComplete="off" maxLength={16} />}</form.AppField>
          <Opt name="cargoSums">
            <div data-testid="cargo-sums" className="@md:col-span-2">
              <p className="mb-2 text-muted-foreground">{t('fromContainers')}</p>
              <DetailList items={[
                { label: t('packages'), value: saved?.packages }, { label: t('weightKg'), value: saved?.weightKg && showAmount(saved.weightKg) },
                { label: t('volumeCbm'), value: saved?.volumeCbm && showAmount(saved.volumeCbm) },
              ]} />
            </div>
          </Opt>
          <form.AppField name="term">{(field) => <field.SelectInput label={t('term')} disabled={disabled} options={TERMS.map((value) => ({ value, label: t(`terms.${value}`) }))} />}</form.AppField>
          <form.AppField name="kind">{(field) => <field.SelectInput label={t('kind')} disabled={disabled} options={KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))} />}</form.AppField>
          <form.AppField name="issuedAt">{(field) => <field.TextInput label={t('issuedAt')} maxLength={100} autoComplete="off" />}</form.AppField>
          <form.AppField name="issuedOn" validators={{ onSubmit: date }}>{(field) => <field.DateInput label={t('issuedOn')} disabled={disabled} />}</form.AppField>
        </div>
      </Section>
    </div>
  );
}
