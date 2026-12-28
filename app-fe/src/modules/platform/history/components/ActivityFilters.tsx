'use client';
import { SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { useAppForm } from '@/common/form';
import { date } from '@/common/form/validators';
import { Button } from '@/common/ui/button';
import { useAppContext } from '../../hooks';
import type { ActivitySearch } from '../queries';
import { ACTIONS } from '../types';

type Filters = Omit<ActivitySearch, 'page' | 'size'>;
/** A list cannot offer an empty value, so "all" stands for it while the form is open. */
const ALL = 'all';
const RESULTS = ['done', 'refused'] as const;

const valuesOf = ({ from, to, loginId, screen, action, result }: Filters) =>
  ({ from, to, loginId, screen: screen || ALL, action: action || ALL, result: result || ALL });

/** Follows the address when that changes, as with Back. It is no record, so leaving it asks nothing: it has no `Frame`. */
export function ActivityFilters({ search, onSearch }: { search: ActivitySearch; onSearch: (filters: Filters) => void }) {
  const t = useTranslations('history');
  const common = useTranslations('common');
  const programs = useAppContext().data?.data.programs ?? [];
  const wanted = JSON.stringify(valuesOf(search));
  const form = useAppForm({
    defaultValues: valuesOf(search),
    onSubmit: ({ value }) => {
      const chosen = (name: 'screen' | 'action' | 'result') => (value[name] === ALL ? '' : value[name]);
      onSearch({ from: value.from, to: value.to, loginId: value.loginId.trim(), screen: chosen('screen'), action: chosen('action'), result: chosen('result') });
    },
  });
  useEffect(() => { form.reset(JSON.parse(wanted) as ReturnType<typeof valuesOf>); }, [form, wanted]);

  const all = { value: ALL, label: t('all') };
  /** An address may ask for what the list does not offer, such as one reason of a refusal. */
  const withAsked = (options: { value: string; label: string }[], asked: string) =>
    [all, ...options, ...(asked && !options.some(({ value }) => value === asked) ? [{ value: asked, label: asked }] : [])];
  return (
    <form.AppForm>
      {/* eslint-disable-next-line no-restricted-syntax -- a search, not a record: Frame would call it unsaved */}
      <form role="search" noValidate className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void form.handleSubmit(); }}>
        <form.AppField name="from" validators={{ onSubmit: date }}>{(field) => <field.DateInput label={t('from')} className="w-36" />}</form.AppField>
        <form.AppField name="to" validators={{ onSubmit: date }}>{(field) => <field.DateInput label={t('to')} className="w-36" />}</form.AppField>
        <form.AppField name="loginId">{(field) => <field.TextInput label={t('loginId')} maxLength={50} className="w-36" />}</form.AppField>
        <form.AppField name="screen">
          {(field) => <field.SelectInput label={t('screen')} className="w-44" options={withAsked(programs.map(({ code, name }) => ({ value: code, label: name })), search.screen)} />}
        </form.AppField>
        <form.AppField name="action">
          {(field) => <field.SelectInput label={t('action')} className="w-44" options={withAsked(ACTIONS.map((action) => ({ value: action, label: t(`actions.${action}`) })), '')} />}
        </form.AppField>
        <form.AppField name="result">
          {(field) => <field.SelectInput label={t('result')} className="w-36" options={withAsked(RESULTS.map((result) => ({ value: result, label: t(result) })), search.result)} />}
        </form.AppField>
        <Button type="submit" variant="outline" data-testid="action-search"><SearchIcon aria-hidden />{common('search')}</Button>
      </form>
    </form.AppForm>
  );
}
