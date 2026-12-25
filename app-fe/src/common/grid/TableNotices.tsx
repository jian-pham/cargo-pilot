'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import type { TableEditing } from './tableEditing';

/**
 * What became of the changes of a whole table: how many were saved, or why nothing was (ADR 0030). A wrong cell says its reason itself, so only
 * what no cell can show is listed: a whole row, or a hidden column. `headers` by the name of the field; `marked` are the fields with a cell.
 */
export function TableNotices<T>({ table, headers, marked, onReload }: { table: TableEditing<T>; headers: Map<string, string>; marked: Set<string>; onReload: () => void }) {
  const t = useTranslations('common');
  const { error, saved } = table;
  const unseen = table.refusals.flatMap(({ key, name, fields }) => fields.filter(({ field }) => !marked.has(field)).map((refusal) => ({ key, name, ...refusal })));
  if (saved !== null) return <Notice tone="success">{t('changesSaved', { count: saved })}</Notice>;
  if (error == null && !unseen.length) return null;
  return (
    <>
      {error != null && <SaveFailure error={error} text={t('loadNewVersionRows')} onReload={onReload} />}
      {unseen.length > 0 && <div data-testid="table-refusals" className="text-sm">
        <p>{t('nothingSaved')}</p>
        <ul className="list-disc pl-5">
          {unseen.map(({ key, name, field, message }) => (
            <li key={`${key} ${field}`}><strong>{name || t('newRow')}</strong>{headers.has(field) && ` · ${headers.get(field)}`}: {message}</li>
          ))}
        </ul>
      </div>}
    </>
  );
}
