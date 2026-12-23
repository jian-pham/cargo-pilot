'use client';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { formatListSearch, type ListSearch, parseListSearch, tabName } from '@/common/navigation/address';
import { AppLink, useNavigate } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { useErrorText } from '@/common/api/errors';
import { usePartnerList } from './hooks';

export function PartnerList({ search: address, canWrite }: { search: string; canWrite: boolean }) {
  const t = useTranslations();
  const nav = useNavigate();
  const errorText = useErrorText();
  const search = parseListSearch(address);
  const setSearch = (next: ListSearch) => nav.push(tabName('PARTNER') + formatListSearch(next));
  const { data, error, refetch } = usePartnerList(search);
  const meta = data?.meta;

  // The box follows the address (Back, a typed link) but is otherwise the user's own.
  const box = useRef<HTMLInputElement>(null);
  const shown = useRef(address);
  useEffect(() => {
    if (shown.current === address) return;
    shown.current = address;
    if (box.current) box.current.value = parseListSearch(address).q;
  }, [address]);

  return (
    <div className="grid gap-4">
      <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setSearch({ q: String(new FormData(e.currentTarget).get('q')), page: 0 }); }}>
        <input ref={box} defaultValue={search.q} name="q" type="search" maxLength={100} aria-label={t('common.search')} placeholder={t('common.search')} className="
          h-9 w-72 rounded-md border border-border px-3
        " />
        <Button type="submit" variant="outline">{t('common.search')}</Button>
        {canWrite && <Button className="ml-auto" onClick={() => nav.push(tabName('PARTNER', 'new'))}>{t('common.new')}</Button>}
      </form>
      {error && <div role="alert" className="text-destructive">{errorText.message(error)} <Button variant="outline" onClick={() => refetch()}>{t('common.retry')}</Button></div>}
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border text-left">
            {(['code', 'name', 'taxId', 'email'] as const).map((c) => <th key={c} scope="col" className="px-3 py-2 font-medium">{t(`partner.${c}`)}</th>)}
          </tr>
        </thead>
        <tbody>
          {data?.data.map((p) => (
            <tr key={p.id} className="border-b border-border hover:bg-sunken">
              <td className="px-3 py-2"><AppLink href={tabName('PARTNER', p.id)} className="font-medium text-primary hover:underline">{p.code}</AppLink></td>
              <td className="px-3 py-2">{p.name}</td>
              <td className="px-3 py-2">{p.taxId}</td>
              <td className="px-3 py-2">{p.email}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {meta && (
        <div className="flex items-center gap-2">
          <span className="mr-auto text-muted-foreground">{t('common.total', { total: meta.total })}</span>
          <Button variant="outline" disabled={meta.page === 0} onClick={() => setSearch({ ...search, page: meta.page - 1 })}>{t('common.previous')}</Button>
          <Button variant="outline" disabled={(meta.page + 1) * meta.size >= meta.total} onClick={() => setSearch({ ...search, page: meta.page + 1 })}>{t('common.next')}</Button>
        </div>
      )}
    </div>
  );
}
