'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ComponentType, createContext, type ReactNode, useContext, useMemo } from 'react';
import { api } from '@/common/api/client';
import { Loading } from '@/common/components/feedback/Loading';
import { ReadFailure } from '@/common/components/feedback/StatePage';
import { useFieldContext } from '@/common/form/context';
import { choicesQuery } from './queries';
import { NO_OPTS, type Opts, type OptSheet, readSheet } from './sheet';

const OptsContext = createContext<Opts>(NO_OPTS);
/** What the options of the company change here. Outside `OptScreen` nothing is changed. */
export const useOpts = () => useContext(OptsContext);

/**
 * Around a screen that options change (ADR 0038). Every form, table, list of facts and question before saving in it follows `sheet` by itself.
 * `chosen` counts before the choice of the company: what a record was made with. Keep it the same object while nothing changes.
 */
export function OptScreen({ sheet, chosen, children }: { sheet: OptSheet; chosen?: Record<string, string>; children: ReactNode }) {
  const { data, error, refetch } = useQuery(choicesQuery(api.get));
  const company = data?.data;
  const opts = useMemo(() => company && readSheet(sheet, { ...company, ...chosen }), [sheet, company, chosen]);
  if (!opts) return error ? <ReadFailure error={error} onRetry={refetch} /> : <Loading />;
  return <OptsContext value={opts}>{children}</OptsContext>;
}

/** Any part of a screen, under a name that a sheet can hide. */
export function Opt({ name, children }: { name: string; children: ReactNode }) {
  return useOpts().shows(name) && children;
}

/** `lines[0].amount` is `amount` in a sheet. */
export const optName = (field: string) => field.slice(field.lastIndexOf('.') + 1);

/** Around every kind of field of a form. */
export const withOpts = <P extends { label: string }>(Input: ComponentType<P>) => function WithOpts(props: P) {
  const t = useTranslations();
  const opts = useOpts();
  const name = optName(useFieldContext<unknown>().name);
  const label = opts.label(name, 'form');
  return opts.shows(name, 'form') && <Input {...props} label={label ? t(label) : props.label} />;
};

/** The columns that are left, with their names. `nameOf` must stay the same function. */
export function useOptColumns<C extends { header?: unknown }>(columns: C[], nameOf: (column: C) => string | undefined): C[] {
  const t = useTranslations();
  const opts = useOpts();
  return useMemo(() => (opts === NO_OPTS ? columns : columns.flatMap((column) => {
    const name = nameOf(column);
    if (name === undefined) return [column];
    const label = opts.label(name, 'grid');
    return opts.shows(name, 'grid') ? [label ? { ...column, header: t(label) } : column] : [];
  })), [columns, nameOf, opts, t]);
}
