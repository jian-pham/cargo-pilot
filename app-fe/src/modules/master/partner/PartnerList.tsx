'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AppLink, useNavigate } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { api } from '@/common/api/client';
import { partnerListQuery } from './queries';

export function PartnerList({ canWrite }: { canWrite: boolean }) {
  const t = useTranslations();
  const nav = useNavigate();
  const [search, setSearch] = useState({ q: '', page: 0 });
  const { data, isError, refetch } = useQuery({ ...partnerListQuery(api, search.q, search.page), placeholderData: keepPreviousData });
  const meta = data?.meta;

  return (
    <div className="grid gap-4">
      <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setSearch({ q: String(new FormData(e.currentTarget).get('q')), page: 0 }); }}>
        <input name="q" type="search" maxLength={100} aria-label={t('common.search')} placeholder={t('common.search')} className="h-9 w-72 rounded-md border border-line px-3" />
        <Button type="submit" variant="outline">{t('common.search')}</Button>
        {canWrite && <Button className="ml-auto" onClick={() => nav.push('/partners/new')}>{t('common.new')}</Button>}
      </form>
      {isError && <div role="alert" className="text-danger">{t('errors.unknown')} <Button variant="outline" onClick={() => refetch()}>{t('common.retry')}</Button></div>}
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-line text-left">
            {(['code', 'name', 'taxId', 'email'] as const).map((c) => <th key={c} scope="col" className="px-3 py-2 font-medium">{t(`partner.${c}`)}</th>)}
          </tr>
        </thead>
        <tbody>
          {data?.data.map((p) => (
            <tr key={p.id} className="border-b border-line hover:bg-surface">
              <td className="px-3 py-2"><AppLink href={`/partners/${p.id}`} className="font-medium text-brand hover:underline">{p.code}</AppLink></td>
              <td className="px-3 py-2">{p.name}</td>
              <td className="px-3 py-2">{p.taxId}</td>
              <td className="px-3 py-2">{p.email}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {meta && (
        <div className="flex items-center gap-2">
          <span className="mr-auto text-muted">{t('common.total', { total: meta.total })}</span>
          <Button variant="outline" disabled={meta.page === 0} onClick={() => setSearch({ ...search, page: meta.page - 1 })}>{t('common.previous')}</Button>
          <Button variant="outline" disabled={(meta.page + 1) * meta.size >= meta.total} onClick={() => setSearch({ ...search, page: meta.page + 1 })}>{t('common.next')}</Button>
        </div>
      )}
    </div>
  );
}
