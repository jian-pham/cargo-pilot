'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { withFieldGroup } from '@/common/form';
import { LANGUAGE_OPTIONS } from '@/common/form/languages';
import { usePlaces } from '@/common/form/places';
import { required } from '@/common/form/validators';
import { useCustomers } from '../../customers/hooks';

export const EMPTY_COMPANY = { customerCode: '', code: '', name: '', country: '', currency: '', timeZone: '', language: 'en' };
/** Where the fields are in a form: at its top, under the names the backend uses. */
export const COMPANY_FIELDS = {
  customerCode: 'customerCode', code: 'code', name: 'name', country: 'country', currency: 'currency', timeZone: 'timeZone', language: 'language',
} as const;
/** Users type the code to sign in, so it has the plainest letters only. */
const tenantCode = ({ value }: { value: string }) => required({ value }) ?? (/^[a-z][a-z0-9-]*$/.test(value) ? undefined : 'tenantCode');

/** Who a new tenant is, and which customer it belongs to. */
export const CompanyFields = withFieldGroup({
  defaultValues: EMPTY_COMPANY,
  render: function Fields({ group }) {
    const t = useTranslations('tenants');
    const system = useTranslations('system');
    const common = useTranslations('common');
    const places = usePlaces();
    const [q, search] = useState('');
    const customers = useCustomers({ q }).data?.data ?? [];
    return (
      <>
        <group.AppField name="customerCode" validators={{ onSubmit: required }}>
          {(field) => <field.ComboInput label={t('customer')} className="@md:col-span-2" onSearch={search} options={customers.map((c) => ({
            value: c.code, label: `${c.code} · ${c.name}${c.state === 'ACTIVE' ? '' : ` (${system(c.state)})`}`,
          }))} />}
        </group.AppField>
        <group.AppField name="code" validators={{ onSubmit: tenantCode }}>{(field) => <field.TextInput label={t('codeForever')} maxLength={30} autoComplete="off" />}</group.AppField>
        <group.AppField name="name" validators={{ onSubmit: required }}>{(field) => <field.TextInput label={system('displayName')} maxLength={200} />}</group.AppField>
        <group.AppField name="country" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label={t('country')} options={places.countries} />}</group.AppField>
        <group.AppField name="currency" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label={t('currency')} options={places.currencies} />}</group.AppField>
        <group.AppField name="timeZone" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label={t('timeZone')} options={places.timeZones} />}</group.AppField>
        <group.AppField name="language">{(field) => <field.SelectInput label={common('language')} options={LANGUAGE_OPTIONS} />}</group.AppField>
      </>
    );
  },
});
