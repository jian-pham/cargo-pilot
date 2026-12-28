'use client';
import { useTranslations } from 'next-intl';
import { type Moment, showMoment } from '@/common/api/moment';
import { showDate } from '@/common/form/date';
import type { Change, FieldChange } from '../types';

/** Where a form already names the fields of a record, so that a field has one name, also one that the company gave it. The others are in `history.json`. */
const NAMED_BY: Record<string, string> = { TradePartner: 'partner', Location: 'location', Bill: 'trialBill' };

const isMoment = (value: unknown): value is Moment => typeof value === 'object' && value !== null && 'local' in value && 'zone' in value;

/** What `all` has and `others` have not. Two equal lines count as two. */
function without(all: unknown[], others: unknown[]) {
  const left = others.map((one) => JSON.stringify(one));
  return all.filter((one) => {
    const at = left.indexOf(JSON.stringify(one));
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

/** What a change did to each field. Old values are struck out as well as coloured, so nobody needs to see the colour. */
export function Changes({ change: { entity, action, changes } }: { change: Change }) {
  const t = useTranslations();
  const nameOf = (field: string) =>
    [`${NAMED_BY[entity]}.${field}`, `history.fields.${entity}.${field}`].filter((key) => t.has(key)).map((key) => t(key))[0] ?? field;
  const show = (value: unknown): string => {
    if (value === null || value === undefined || value === '') return '–';
    if (typeof value === 'boolean') return t(value ? 'history.yes' : 'history.no');
    if (isMoment(value)) return showMoment(value);
    if (Array.isArray(value)) return value.map(show).join(', ');
    // A part of the record, such as a line of a bill.
    if (typeof value === 'object') return `(${Object.entries(value).map(([name, one]) => `${nameOf(name)}: ${show(one)}`).join(' · ')})`;
    return showDate(String(value));
  };
  const old = (value: unknown) => <del className="text-destructive">{show(value)}</del>;
  const next = (value: unknown) => <ins className="text-success no-underline">{show(value)}</ins>;
  const difference = ({ before, after }: FieldChange) => {
    if (action === 'DELETE') return old(before);
    if (!Array.isArray(before) && !Array.isArray(after)) return <>{old(before)} → {next(after)}</>;
    // Of a list only what went and what came is known, so there is no arrow from one to the other.
    const [was, is] = [before, after].map((part): unknown[] => (Array.isArray(part) ? part : []));
    const [gone, come] = [without(was!, is!), without(is!, was!)];
    return <>{gone.length > 0 && <>{t('history.removed')} {old(gone)} </>}{come.length > 0 && <>{t('history.added')} {next(come)}</>}</>;
  };
  if (changes.length === 0) return null;
  return (
    <ul className="grid gap-1">
      {changes.map((one) => (
        <li key={one.field} className="wrap-anywhere" data-testid={`change-${one.field}`}>
          <span className="text-muted-foreground">{nameOf(one.field)}:</span> {difference(one)}
        </li>
      ))}
    </ul>
  );
}
