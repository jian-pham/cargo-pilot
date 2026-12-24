'use client';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { plain } from '@/common/menu/tree';
import { Button } from '@/common/ui/button';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { usePrograms } from './hooks';
import { ProgramDialog } from './ProgramDialog';
import type { Program } from './types';

/** Every program there is. The list comes whole, so it is searched here. */
export function ProgramList() {
  const t = useTranslations('programs');
  const system = useTranslations('system');
  const [{ q }, change] = useListSearch();
  const query = usePrograms();
  const [open, setOpen] = useState<Program | null>(null);
  const all = query.data?.data;
  const found = useMemo(() => all && { data: all.filter((p) => plain([p.code, p.nameEn, p.nameVi].join(' ')).includes(plain(q))), meta: null }, [all, q]);
  const columns: ListColumn<Program>[] = [
    { key: 'code', header: system('code'), width: 160, cell: (p) => <Button variant="link" className="h-auto p-0" data-testid="action-edit" onClick={() => setOpen(p)}>{p.code}</Button> },
    { key: 'nameEn', header: t('nameEn'), cell: (p) => p.nameEn },
    { key: 'nameVi', header: t('nameVi'), cell: (p) => p.nameVi },
    { key: 'controls', header: t('controls'), wrap: true, cell: (p) => p.controls.map(({ name }) => name).join(', ') },
    { key: 'packages', header: t('packages'), width: 110, cell: (p) => p.packages },
    { key: 'state', header: system('state'), width: 110, cell: (p) => <StatusLabel tone={p.active ? 'success' : 'neutral'}>{t(p.active ? 'on' : 'off')}</StatusLabel> },
  ];
  return (
    <Page title={system('programs')}>
      <SearchForm q={q} onSearch={(next) => change({ q: next })} />
      <ListTable columns={columns} query={{ ...query, data: found }} rowKey={(p) => p.code} empty={t('noMatch', { q })} />
      {open && <ProgramDialog program={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
