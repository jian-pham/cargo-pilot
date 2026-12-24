'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/Notice';
import { SaveFailure } from '@/common/components/SaveFailure';
import type { TableChanges } from './tableEditing';

/** What became of the changes of a whole table: why nothing was saved, row by row, or how many were (ADR 0030). `headers` by the name of the field. */
export function TableNotices<T>({ table, headers, onReload }: { table: TableChanges<T>; headers: Map<string, string>; onReload: () => void }) {
  const t = useTranslations('common');
  const { error, saved, refusals } = table;
  if (saved !== null) return <Notice tone="success">{t('changesSaved', { count: saved })}</Notice>;
  if (error == null) return null;
  return (
    <>
      <SaveFailure error={error} text={t('loadNewVersionRows')} onReload={onReload} />
      {refusals.length > 0 && <div data-testid="table-refusals" className="text-sm">
        <p>{t('nothingSaved')}</p>
        <ul className="list-disc pl-5">
          {refusals.flatMap(({ key, name, fields }) => fields.map(({ field, message }) => (
            <li key={`${key} ${field}`}><strong>{name}</strong>{headers.has(field) && ` · ${headers.get(field)}`}: {message}</li>
          )))}
        </ul>
      </div>}
    </>
  );
}
