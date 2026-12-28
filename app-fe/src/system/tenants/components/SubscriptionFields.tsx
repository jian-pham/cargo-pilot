'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { withFieldGroup } from '@/common/form';
import { date, required, requiredDate } from '@/common/form/validators';
import { usePackageChoices } from '../hooks';
import type { SubscriptionInput } from '../types';

export const EMPTY_SUBSCRIPTION = { packageCode: '', startsOn: '', endsOn: '' };
/** Where the fields are in a form: at its top, under the names the backend uses. */
export const SUBSCRIPTION_FIELDS = { packageCode: 'packageCode', startsOn: 'startsOn', endsOn: 'endsOn' } as const;
export const toSubscription = ({ packageCode, startsOn, endsOn }: typeof EMPTY_SUBSCRIPTION): SubscriptionInput => ({ packageCode, startsOn, endsOn: endsOn || null });

/** A package and its days. */
export const SubscriptionFields = withFieldGroup({
  defaultValues: EMPTY_SUBSCRIPTION,
  render: function Fields({ group }) {
    const t = useTranslations('tenants');
    const [q, search] = useState('');
    const packages = usePackageChoices(q).data?.data ?? [];
    return (
      <div className="grid items-start gap-4 @md:grid-cols-2">
        <group.AppField name="packageCode" validators={{ onSubmit: required }}>
          {(field) => <field.ComboInput label={t('package')} className="@md:col-span-2" options={packages.map((p) => ({ value: p.code, label: p.name }))} onSearch={search} />}
        </group.AppField>
        <group.AppField name="startsOn" validators={{ onSubmit: requiredDate }}>{(field) => <field.DateInput label={t('startsOn')} />}</group.AppField>
        <group.AppField name="endsOn" validators={{ onSubmit: ({ value }) => date({ value }) ?? (value && value < group.state.values.startsOn ? 'endBeforeStart' : undefined) }}>
          {(field) => <field.DateInput label={t('endsOnOptional')} />}
        </group.AppField>
      </div>
    );
  },
});
